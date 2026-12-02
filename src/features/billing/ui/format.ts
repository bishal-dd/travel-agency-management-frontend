export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Thimphu",
  });

export const fmtMoney = (amount: number, currency: string) =>
  `${currency === "BTN" ? "Nu" : currency} ${amount.toLocaleString("en-IN")}`;

export const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;
