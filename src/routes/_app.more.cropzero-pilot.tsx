import { createFileRoute } from "@tanstack/react-router";
import { useMemo,useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { HtcCard,SectionHeader } from "@/components/htc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { planCropZeroPilot } from "@/modules/integration/cropzero/cropzero.functions";
import { cropZero, explicitSizeFrame, type PlatformTarget } from "@/cropzero";

export const Route=createFileRoute("/_app/more/cropzero-pilot")({component:CropZeroPilot});

const TARGETS: PlatformTarget[]=[
  {surface:"square",frame:explicitSizeFrame("pilot.square",1080,1080),verificationStatus:"verified"},
  {surface:"portrait",frame:explicitSizeFrame("pilot.portrait",1080,1350),verificationStatus:"verified"},
  {surface:"vertical",frame:explicitSizeFrame("pilot.vertical",1080,1920),verificationStatus:"verified"},
  {surface:"landscape",frame:explicitSizeFrame("pilot.landscape",1920,1080),verificationStatus:"verified"},
];

async function filePayload(file:File){
  const bytes=await file.arrayBuffer();
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))).map(b=>b.toString(16).padStart(2,"0")).join("");
  const image=await createImageBitmap(file);
  const b64=await new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result).split(",")[1]??"");
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(file);
  });
  return {
    source:{
      protocolVersion:cropZero.protocolVersion,
      sourceId:"sha256:"+hash,
      width:image.width,
      height:image.height,
      mimeType:file.type as "image/jpeg"|"image/png"|"image/webp",
      byteSize:file.size,
      sha256:hash,
    },
    imageBase64:b64,
  };
}

function CropZeroPilot(){
  const [file,setFile]=useState<File|null>(null);
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState<any>(null);
  const [dryRunToken,setDryRunToken]=useState<string|null>(null);
  const targetLabel=useMemo(()=>TARGETS.map(t=>t.surface+" "+t.frame.nominal?.width+"×"+t.frame.nominal?.height).join(" · "),[]);

  const execute=async(dryRun:boolean)=>{
    if(!file)return;
    setBusy(true);
    try{
      const payload=await filePayload(file);
      if(!dryRun && dryRunToken!==payload.source.sourceId) throw new Error("Run a dry-run for this exact source before write.");
      const response=await planCropZeroPilot({data:{...payload,targets:TARGETS,mode:"STRICT",dryRun}});
      setResult(response);
      if(dryRun)setDryRunToken(payload.source.sourceId);
    }finally{setBusy(false);}
  };

  return <div className="space-y-6 pb-24">
    <PageHeader title="CropZero platform pilot" subtitle="Real governed vision → semantic regions → target-frame plans. Dry-run is mandatory before write."/>
    <HtcCard>
      <SectionHeader title="Vision stack"/>
      <p className="text-sm text-muted-foreground">Google Vertex AI / Gemini via Atlas Cloud governance. Image bytes are ephemeral model input; the write receipt stores plan summaries, not pixels.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Badge variant="outline">Vertex AI</Badge><Badge variant="outline">gemini-2.5-flash</Badge><Badge variant="outline">CropZero {cropZero.protocolVersion}</Badge>
      </div>
    </HtcCard>
    <HtcCard>
      <SectionHeader title="Target frames"/>
      <p className="text-sm text-muted-foreground">{targetLabel}</p>
    </HtcCard>
    <HtcCard>
      <SectionHeader title="Pilot source"/>
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{setFile(e.target.files?.[0]??null);setDryRunToken(null);setResult(null);}}/>
      <div className="mt-4 flex gap-2">
        <Button disabled={!file||busy} onClick={()=>void execute(true)}>{busy?"Working…":"1. Dry-run vision + plans"}</Button>
        <Button variant="outline" disabled={!file||busy||!dryRunToken} onClick={()=>void execute(false)}>2. Authorise live plan receipt</Button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Changing the source invalidates the write gate. Live write is unavailable until the exact source hash has completed dry-run.</p>
    </HtcCard>
    {result&&<HtcCard>
      <SectionHeader title={result.mode==="dry_run"?"Dry-run result":"Live receipt result"}/>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {result.planning.outcomes.map((outcome:any)=><div key={outcome.surface} className="rounded-lg border p-3">
          <div className="flex justify-between gap-2"><strong>{outcome.surface}</strong><Badge variant="outline">{outcome.status}</Badge></div>
          <p className="mt-2 text-xs text-muted-foreground">{outcome.plan.strategy}</p>
          <p className="mt-1 font-mono text-[10px] break-all">{outcome.plan.planId}</p>
        </div>)}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Vision proposals: {result.vision.proposals.length} · latency {result.vision.latencyMs}ms · estimated AUD {Number(result.vision.estimatedCostAud).toFixed(4)} · event written: {String(result.eventWritten)}</p>
    </HtcCard>}
  </div>;
}
