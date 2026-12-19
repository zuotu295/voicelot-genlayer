import assert from "node:assert/strict";
import fs from "node:fs";
import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
const e = JSON.parse(fs.readFileSync("evidence.json"));
const rpc = createClient({ chain: studionet });
assert.equal(await rpc.getChainId(), 61999);
assert.deepEqual(
  Buffer.from(await rpc.getContractCode(e.address)),
  fs.readFileSync("contracts/main.py"),
);
assert.equal(e.events.length, 5);
for (const [i, event] of e.events.entries()) {
  const r = await rpc.getTransaction({ hash: event.hash });
  assert.equal(r.statusName, "FINALIZED");
  assert.equal(r.result_name, "MAJORITY_AGREE");
  const leaders = [r.consensus_data.leader_receipt].flat();
  assert.equal(
    (leaders.find((x) => x.mode === "leader") || leaders[0]).execution_result,
    "SUCCESS",
  );
  assert.equal(r.from_address.toLowerCase(), event.actor.toLowerCase());
  assert.equal(
    (i ? r.to_address : r.data.contract_address).toLowerCase(),
    e.address.toLowerCase(),
  );
  console.log(event.name, event.hash, r.statusName, r.result_name);
}
async function read(functionName, ...args) {
  return JSON.parse(
    await rpc.readContract({
      address: e.address,
      functionName,
      args,
      transactionHashVariant: "latest-final",
    }),
  );
}
const current = await read("lot", 1);
assert.equal(current.owner, e.record.owner);
assert.deepEqual(current.offers.slice(0, 2), e.record.offers);
assert.equal(current.offers[1].blockedBy, 1);

const browser = await rpc.getTransaction({ hash: e.browser.hash });
assert.equal(browser.statusName, "FINALIZED");
assert.equal(browser.result_name, "MAJORITY_AGREE");
assert.equal(browser.to_address.toLowerCase(), e.address.toLowerCase());
const leaders = [browser.consensus_data.leader_receipt].flat();
assert.equal(
  (leaders.find((x) => x.mode === "leader") || leaders[0]).execution_result,
  "SUCCESS",
);
console.log("Browser transaction verified", e.browser.hash);
