import {
  $,
  read,
  write,
  short,
  label,
  init,
  safe,
  account,
  status,
} from "./chain";
let selected = Number(location.hash.slice(1)) || 0,
  lot,
  serial = 0;
const channels = ["radio", "podcast", "stream"];
function draw() {
  $("lotid").textContent = "LOT " + String(lot.number).padStart(3, "0");
  $("title").textContent = lot.title;
  $("owner").textContent =
    "Listed by " + lot.owner + (lot.owner === account ? " · You" : "");
  $("submit").disabled = lot.owner === account;
  $("submit").textContent =
    lot.owner === account ? "Your listing" : "Request placement　↗";
  $("calendar").innerHTML = channels
    .map((channel) => {
      const cells = Array.from({ length: 52 }, (_, i) => {
        const active = lot.offers.filter(
          (o) =>
            o.state === "BOOKED" &&
            o.channels.includes(channel) &&
            o.start <= i + 1 &&
            o.end >= i + 1,
        );
        const state = !active.length
          ? "open"
          : active[0].exclusive
            ? "exclusive"
            : "shared";
        return `<i class="${state}" title="Week ${i + 1} · ${state}"></i>`;
      });
      return `<div>${channel}<section>${cells.join("")}</section></div>`;
    })
    .join("");
  $("count").textContent = lot.offers.length + " / 64";
  $("ledger").innerHTML =
    lot.offers
      .slice()
      .reverse()
      .map((o) => {
        const owner = lot.owner === account;
        const buttons =
          o.state === "PENDING" && (owner || o.buyer === account)
            ? (owner
                ? `<button data-yes="1" data-id="${o.id}">Book</button> `
                : "") +
              `<button data-id="${o.id}">${owner ? "Decline" : "Withdraw"}</button>`
            : "";
        return `<article><div class="row"><strong>#${o.id}　W${o.start} – ${o.end}</strong><small>${o.state}${o.blockedBy ? " · #" + o.blockedBy : ""}</small></div>
  <p>${label(o.brief)}</p><b>${o.exclusive ? "Exclusive" : "Shared"} · ${o.channels.join(" / ")}</b><p title="${o.buyer}">${short(o.buyer)}${o.buyer === account ? " · You" : ""}</p>${buttons}</article>`;
      })
      .join("") || "<p>No requests yet. The full season is open.</p>";
  $("ledger")
    .querySelectorAll("button")
    .forEach(
      (btn) =>
        (btn.onclick = safe(() =>
          write(
            "decide",
            [lot.number, +btn.dataset.id, !!btn.dataset.yes],
            refresh,
          ),
        )),
    );
}
async function openLot(n) {
  const token = ++serial;
  const data = await read("lot", n);
  if (token !== serial) return;
  if (!data.number) throw Error("Lot not found. Check its number.");
  selected = n;
  location.hash = n;
  lot = data;
  draw();
}
async function refresh() {
  const latest = await read("latest");
  if (!latest) {
    $("title").textContent = "No takes yet";
    return;
  }
  await openLot(selected || latest);
  const items = await Promise.all(
    Array.from({ length: Math.min(latest, 4) }, (_, i) =>
      read("lot", latest - i),
    ),
  );
  $("recent").replaceChildren(
    ...items.map((item) => {
      const btn = document.createElement("button");
      btn.textContent = "#" + item.number + "　" + item.title;
      btn.onclick = safe(() => openLot(item.number));
      return btn;
    }),
  );
}
$("refresh").onclick = safe(refresh);
$("lookup").onsubmit = safe((e) => {
  e.preventDefault();
  return openLot(+$("number").value);
});
$("publish").onclick = () =>
  account ? $("listing").showModal() : $("connect").click();
$("create").onsubmit = safe(async (e) => {
  e.preventDefault();
  $("listing").close();
  await write("list_take", [$("name").value], async () => {
    selected = 0;
    await refresh();
  });
});
$("offer").onsubmit = safe(async (e) => {
  e.preventDefault();
  if (!lot) return status("Select a valid lot first.");
  const start = +$("start").value,
    end = +$("end").value;
  if (start > end) return status("Choose a last week on or after the first.");
  await write("request", [lot.number, start, end, $("brief").value], refresh);
});
init(refresh);
