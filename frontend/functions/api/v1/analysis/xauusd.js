const values=[2632,2635.5,2631.8,2638.2,2641,2639.4,2644.8,2642.1,2647.3,2650,2646.5,2652.8,2655.1,2651.2,2657.6,2660.4,2658,2663.2,2661.5,2666,2664.3,2668.5,2665.8,2671,2669.2,2674.1,2672,2677.4,2675.6,2680];
const average=(items,n)=>+(items.slice(-n).reduce((sum,value)=>sum+value,0)/n).toFixed(2);
function calculateRsi(items,period=14){
  const changes=items.slice(1).map((value,index)=>value-items[index]).slice(-period);
  const gains=changes.reduce((sum,value)=>sum+Math.max(value,0),0)/period;
  const losses=changes.reduce((sum,value)=>sum+Math.max(-value,0),0)/period;
  if(losses===0)return gains===0?50:100;
  return +(100-100/(1+gains/losses)).toFixed(1);
}
export async function onRequestGet(){
  const sma5=average(values,5),sma14=average(values,14),rsi14=calculateRsi(values);
  return Response.json({
    symbol:"XAUUSD",
    feed:"DEMO DATA — NOT LIVE",
    summary:"Indicator calculations for the fixed demonstration series.",
    indicators:{sma_5:sma5,sma_14:sma14,rsi_14:rsi14},
    explanation:"SMA is a rolling average of past sample closes. RSI is a momentum calculation over the sample series. These values describe the demonstration dataset only; they are not current market measurements, forecasts, or instructions.",
    educational_note:"No live quote feed is connected."
  });
}
