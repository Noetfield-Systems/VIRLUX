export function compare(amount, incumbentPct, alternativePct, fixedIncumbent=0, fixedAlternative=0){
  const values=[amount,incumbentPct,alternativePct,fixedIncumbent,fixedAlternative];
  if(values.some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0)||amount<=0||amount>100000000||incumbentPct>100||alternativePct>100) throw new RangeError('Enter valid non-negative amounts and percentages.');
  const cents=x=>Math.round((x+Number.EPSILON)*100)/100;
  const incumbent=cents(amount*incumbentPct/100+fixedIncumbent),alternative=cents(amount*alternativePct/100+fixedAlternative);
  return {amount,incumbent,alternative,difference:cents(incumbent-alternative)};
}
