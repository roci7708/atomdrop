import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#ec4899";
const ABI = [
  { name:"createDrop", type:"function", stateMutability:"payable", inputs:[{name:"perClaim",type:"uint256"},{name:"maxClaims",type:"uint256"},{name:"duration",type:"uint256"},{name:"dropName",type:"string"}], outputs:[{type:"uint256"}] },
  { name:"claim", type:"function", stateMutability:"nonpayable", inputs:[{name:"id",type:"uint256"}], outputs:[] },
  { name:"getDrop", type:"function", stateMutability:"view", inputs:[{name:"id",type:"uint256"}], outputs:[{type:"tuple",components:[{name:"creator",type:"address"},{name:"perClaim",type:"uint256"},{name:"maxClaims",type:"uint256"},{name:"claimed",type:"uint256"},{name:"endAt",type:"uint256"},{name:"dropName",type:"string"}]}] },
  { name:"hasClaimed", type:"function", stateMutability:"view", inputs:[{name:"id",type:"uint256"},{name:"user",type:"address"}], outputs:[{type:"bool"}] },
  { name:"totalDrops", type:"function", stateMutability:"view", inputs:[], outputs:[{type:"uint256"}] },
] as const;
const s: Record<string,React.CSSProperties> = {
  page:{minHeight:"100vh",background:"#080b14",color:"#e2e8f0",fontFamily:"Inter,sans-serif",padding:"24px"},
  header:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:32},
  title:{fontSize:24,fontWeight:700,color:ACCENT},
  tabs:{display:"flex",gap:8,marginBottom:24},
  tab:(a:boolean)=>({padding:"8px 20px",borderRadius:8,border:"none",cursor:"pointer",background:a?ACCENT:"#1e2533",color:a?"#000":"#94a3b8",fontWeight:600}),
  card:{background:"#111827",borderRadius:12,padding:20,marginBottom:16,border:"1px solid #1e2533"},
  label:{display:"block",fontSize:13,color:"#94a3b8",marginBottom:6},
  input:{width:"100%",background:"#1e2533",border:"1px solid #374151",borderRadius:8,padding:"10px 14px",color:"#e2e8f0",fontSize:14,boxSizing:"border-box" as const,marginBottom:14},
  btn:{background:ACCENT,color:"#000",border:"none",borderRadius:8,padding:"10px 20px",fontWeight:700,cursor:"pointer",fontSize:14,marginRight:8},
};
type Airdrop={creator:string;perClaim:bigint;maxClaims:bigint;claimed:bigint;endAt:bigint;dropName:string};
function DropCard({id}:{id:bigint}){
  const {address}=useAccount();
  const {data}=useReadContract({address:ADDR,abi:ABI,functionName:"getDrop",args:[id]});
  const {data:claimed}=useReadContract({address:ADDR,abi:ABI,functionName:"hasClaimed",args:[id,address!],query:{enabled:!!address}});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading}=useWaitForTransactionReceipt({hash});
  if(!data)return null;
  const d=data as Airdrop;
  const active=Date.now()/1000<=Number(d.endAt)&&d.claimed<d.maxClaims;
  const pct=Math.round(Number(d.claimed)*100/Number(d.maxClaims));
  return(
    <div style={s.card}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
        <span style={{fontWeight:700}}>🪂 {d.dropName||"Drop #"+id}</span>
        <span style={{fontSize:11,padding:"2px 8px",borderRadius:12,background:active?ACCENT+"22":"#1e2533",color:active?ACCENT:"#64748b"}}>{active?"Active":"Ended"}</span>
      </div>
      <div style={{display:"flex",gap:20,marginBottom:10}}>
        <div><div style={{fontSize:12,color:"#64748b"}}>Per Claim</div><div style={{fontWeight:700,color:ACCENT}}>{formatEther(d.perClaim)} ETH</div></div>
        <div><div style={{fontSize:12,color:"#64748b"}}>Progress</div><div style={{fontWeight:700}}>{d.claimed.toString()}/{d.maxClaims.toString()} ({pct}%)</div></div>
      </div>
      <div style={{background:"#1e2533",borderRadius:4,height:6,marginBottom:12}}><div style={{background:ACCENT,borderRadius:4,height:6,width:pct+"%"}}/></div>
      {active&&!claimed&&<button style={{...s.btn,opacity:isPending||isLoading?0.6:1}} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"claim",args:[id]})} disabled={isPending||isLoading}>{isPending||isLoading?"Claiming...":"Claim 🪂"}</button>}
      {claimed&&<span style={{fontSize:13,color:"#4ade80"}}>✓ Claimed</span>}
    </div>
  );
}
export default function App(){
  const {isConnected}=useAccount();
  const [tab,setTab]=useState<"browse"|"create">("browse");
  const [form,setForm]=useState({name:"",perClaim:"0.001",maxClaims:"100",duration:"86400"});
  const {writeContract,data:hash,isPending}=useWriteContract();
  const {isLoading:confirming}=useWaitForTransactionReceipt({hash});
  const {data:total}=useReadContract({address:ADDR,abi:ABI,functionName:"totalDrops"});
  const ids=total?Array.from({length:Number(total)},(_,i)=>BigInt(i)):[];
  return(
    <div style={s.page}>
      <div style={s.header}><div><div style={s.title}>🪂 AtomDrop</div><div style={{fontSize:13,color:"#64748b"}}>ETH airdrop platform • {total?.toString()??0} drops</div></div><ConnectButton/></div>
      {!isConnected?<div style={{textAlign:"center",padding:60,color:"#64748b"}}>Connect wallet to claim or create airdrops</div>:(
        <><div style={s.tabs}><button style={s.tab(tab==="browse")} onClick={()=>setTab("browse")}>Active Drops</button><button style={s.tab(tab==="create")} onClick={()=>setTab("create")}>Create Drop</button></div>
        {tab==="browse"&&<div>{ids.length?[...ids].reverse().map(id=><DropCard key={id.toString()} id={id}/>):<div style={{color:"#64748b",padding:20}}>No drops yet</div>}</div>}
        {tab==="create"&&<div style={s.card}>
          <div style={{fontWeight:700,marginBottom:16}}>Create Airdrop</div>
          <label style={s.label}>Drop Name</label><input style={s.input} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Community Drop, Event Reward..."/>
          <label style={s.label}>Per Claim (ETH)</label><input type="number" style={s.input} value={form.perClaim} onChange={e=>setForm({...form,perClaim:e.target.value})} step="0.001"/>
          <label style={s.label}>Max Claims</label><input type="number" style={s.input} value={form.maxClaims} onChange={e=>setForm({...form,maxClaims:e.target.value})}/>
          <label style={s.label}>Duration (seconds)</label><input type="number" style={s.input} value={form.duration} onChange={e=>setForm({...form,duration:e.target.value})}/>
          <div style={{fontSize:13,color:"#94a3b8",marginBottom:14}}>Total ETH needed: {(parseFloat(form.perClaim||"0")*parseInt(form.maxClaims||"0")).toFixed(4)} ETH</div>
          <button style={{...s.btn,opacity:(isPending||confirming)?0.6:1}} onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"createDrop",args:[parseEther(form.perClaim||"0"),BigInt(form.maxClaims),BigInt(form.duration),form.name],value:parseEther((parseFloat(form.perClaim||"0")*parseInt(form.maxClaims||"0")).toString())})} disabled={isPending||confirming}>{isPending||confirming?"Creating...":"Launch Drop 🪂"}</button>
        </div>}</>
      )}
    </div>
  );
}