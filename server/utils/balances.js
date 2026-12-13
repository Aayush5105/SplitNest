// utils/balances.js - the "brain" of the app.
//
// Step 1 (net balance): for every person, work out
//     net = (money they paid) - (their share of the bills)
//   positive net  = others owe them money
//   negative net  = they owe money
// Settlements (payments already made) are counted too.
//
// Step 2 (simplify): turn those balances into the FEWEST payments,
//   by always matching the person who owes the most with the person who is owed the most.
//
// We work in paise (whole numbers) so we never get errors like 0.1 + 0.2 = 0.30000000000000004.

function toPaise(rupees) {
  return Math.round(rupees * 100);
}

function computeNetBalances(memberIds, expenses, settlements) {
  const net = {};
  memberIds.forEach((id) => (net[id] = 0));

  for (const exp of expenses) {
    const total = toPaise(exp.amount);
    const people = exp.splitAmong.map(String);
    if (people.length === 0) continue;

    // Split equally. If it does not divide exactly, the first few people pay 1 paisa extra.
    const baseShare = Math.floor(total / people.length);
    let leftover = total - baseShare * people.length;

    const payer = String(exp.paidBy);
    net[payer] = (net[payer] || 0) + total;

    for (const person of people) {
      let share = baseShare;
      if (leftover > 0) {
        share += 1;
        leftover -= 1;
      }
      net[person] = (net[person] || 0) - share;
    }
  }

  // A settlement: "from" paid "to", so "from" owes less and "to" is owed less.
  for (const s of settlements) {
    const amt = toPaise(s.amount);
    net[String(s.from)] = (net[String(s.from)] || 0) + amt;
    net[String(s.to)] = (net[String(s.to)] || 0) - amt;
  }

  return net; // values are in paise
}

function simplifyDebts(net) {
  const debtors = [];   // people who owe money
  const creditors = []; // people who should get money

  for (const [userId, amount] of Object.entries(net)) {
    if (amount < 0) debtors.push({ userId, amount: -amount });
    if (amount > 0) creditors.push({ userId, amount });
  }

  // Biggest amounts first
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const payments = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    payments.push({ from: debtors[i].userId, to: creditors[j].userId, amount: pay / 100 });

    debtors[i].amount -= pay;
    creditors[j].amount -= pay;

    if (debtors[i].amount === 0) i++;
    if (creditors[j].amount === 0) j++;
  }

  return payments; // amounts back in rupees
}

module.exports = { computeNetBalances, simplifyDebts };
