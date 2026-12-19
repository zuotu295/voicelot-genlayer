import { createClient } from "genlayer-js";
import { studionet as chain } from "genlayer-js/chains";
import evidence from "./evidence.json";

export const $ = (id) => document.getElementById(id);
export const short = (a) => a.slice(0, 6) + "…" + a.slice(-4);
export const label = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const root = "https://explorer-studio.genlayer.com/";
const address = evidence.address;
const rpc = createClient({ chain });
const providers = new Map();
window.addEventListener("eip6963:announceProvider", ({ detail }) =>
  providers.set(detail.provider, detail.info.name),
);
window.dispatchEvent(new Event("eip6963:requestProvider"));
export let account = "";
let wallet,
  busy = false;
const key = "pending:" + address;
export function status(text) {
  $("status").textContent = text;
}
export async function read(functionName, ...args) {
  return JSON.parse(
    String(
      await rpc.readContract({
        address,
        functionName,
        args,
        transactionHashVariant: "latest-final",
      }),
    ),
  );
}
function showHash(hash) {
  $("tx").href = root + "transactions/" + hash;
  $("tx").textContent = "Receipt ↗";
}
export function safe(fn) {
  return async (...args) => {
    try {
      await fn(...args);
    } catch (err) {
      status(
        err.code === 4001
          ? "Signature cancelled."
          : (err.shortMessage || err.message || String(err)).slice(0, 220),
      );
    }
  };
}
async function settle(hash, refresh) {
  showHash(hash);
  for (let i = 0; i < 90; i++) {
    const tx = await rpc.getTransaction({ hash });
    const state = tx.statusName;
    status("GenLayer · " + state);
    if (
      [
        "CANCELED",
        "UNDETERMINED",
        "LEADER_TIMEOUT",
        "VALIDATORS_TIMEOUT",
      ].includes(state)
    ) {
      localStorage.removeItem(key);
      throw Error("Stopped · " + state + " · Check receipt before retrying.");
    }
    if (state === "FINALIZED") {
      localStorage.removeItem(key);
      const receipts = [tx.consensus_data?.leader_receipt].flat();
      const leader = receipts.find((x) => x?.mode === "leader") || receipts[0];
      if (
        tx.result_name !== "MAJORITY_AGREE" ||
        leader?.execution_result !== "SUCCESS"
      ) {
        throw Error(
          "Rejected · " + JSON.stringify(leader?.result ?? tx.result_name),
        );
      }
      status("Finalized · majority agreed. Refreshing…");
      await refresh();
      status("Finalized · majority agreed");
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 4000));
  }
  status("Still pending. Resume tracking without signing again.");
}
export async function write(functionName, args, refresh) {
  if (busy) return;
  if (localStorage.getItem(key)) return $("resume").click();
  if (!account) return $("connect").click();
  busy = true;
  try {
    const signer = account;
    const client = createClient({ chain, account: signer, provider: wallet });
    status("Confirm Studionet in your wallet…");
    const chainId = "0x" + chain.id.toString(16);
    if (Number(await wallet.request({ method: "eth_chainId" })) !== chain.id) {
      const switchNetwork = () =>
        wallet.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId }],
        });
      try {
        await switchNetwork();
      } catch (err) {
        if (err.code !== 4902) throw err;
        await wallet.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId,
              chainName: chain.name,
              nativeCurrency: chain.nativeCurrency,
              rpcUrls: chain.rpcUrls.default.http,
              blockExplorerUrls: [root],
            },
          ],
        });
        await switchNetwork();
      }
    }
    if (Number(await wallet.request({ method: "eth_chainId" })) !== 61999)
      throw Error("Switch to Studionet.");
    const fees = await rpc.estimateTransactionFees();
    if (fees.feeValue > 200000000000000000n)
      throw Error("Fee deposit exceeds 0.2 GEN.");
    const active = await wallet.request({ method: "eth_accounts" });
    if (signer !== account || active[0]?.toLowerCase() !== signer)
      throw Error("Wallet changed. Review before signing.");
    status("Awaiting signature · " + functionName);
    const hash = await client.writeContract({
      address,
      functionName,
      args,
      value: 0n,
      leaderOnly: false,
      fees,
    });
    localStorage.setItem(key, hash);
    await settle(hash, refresh);
  } finally {
    busy = false;
    $("resume").hidden = !localStorage.getItem(key);
  }
}
export function init(refresh) {
  $("contract").href = root + "address/" + address;
  $("deployment").href = root + "transactions/" + evidence.events[0].hash;
  $("connect").onclick = () => {
    const list = $("choices");
    list.replaceChildren();
    if (!providers.size && window.ethereum)
      providers.set(window.ethereum, "Browser wallet");
    if (!providers.size)
      list.textContent =
        "No browser wallet found. Install an EIP-1193 wallet, then reload.";
    for (const [provider, name] of providers) {
      const btn = document.createElement("button");
      btn.textContent = name;
      btn.onclick = safe(async () => {
        $("wallet").close();
        const [a] = await provider.request({ method: "eth_requestAccounts" });
        wallet = provider;
        account = a.toLowerCase();
        $("connect").textContent = short(account);
        provider.once?.("accountsChanged", () => location.reload());
        provider.once?.("disconnect", () => location.reload());
        status("Connected · " + short(account));
        await refresh();
      });
      list.append(btn);
    }
    $("wallet").showModal();
  };
  $("resume").onclick = safe(async () => {
    if (busy) return;
    busy = true;
    try {
      await settle(localStorage.getItem(key), refresh);
    } finally {
      busy = false;
      $("resume").hidden = !localStorage.getItem(key);
    }
  });
  if (localStorage.getItem(key)) {
    $("resume").hidden = false;
    $("resume").click();
  } else safe(refresh)();
}
