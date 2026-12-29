print=function(s) io.write(s,"\n") end
local f=function() end
local tr=setmetatable({Count={value=1},[0]={Name={value="PROBE"},Type={value="Drum"}}},{})
mpc={engine={Version=function() return "x" end},commandManager={NumCommands=function() return 1 end,CanRedo=function() return false end,Undo=f},
engineMode={CurrentMode={value="m"}},tracks={normalTracks=tr,currentTrack={Name={value="PROBE"},PluginPresetIndex={value=0},PluginPresetName={value=""},GetPluginPresetNamePreview=function() return "" end,NextPluginPreset=f}},
clipMatrix={SelectClip=f,CreateClip=f,CopyClip=f,HasClip=function(c,r) return r==0 end,GetClipName=function() return "c" end,GetSelectedClipColumn=function() return 0 end,GetSelectedClipRow=function() return 0 end,SetClipName=f,
selectedClip={events={GetSize=function() return 0 end,CreateNoteEvent=function() return "ev\nx" end,DeleteEvent=f,SetNoteVelocity=function() return "ev2" end,CreateTrackAutomationEvent=function() return "a" end}}},
samples={GetSampleNames=function() return {"s1"} end,GetSampleMetadata=function() return {Key="C"} end},
filesystem={Read=function() return "ab c" end},project={Save=function() return true end,Load=function() return false end},
controlSurface={qlinks={GetNumQLinks=function() return 1 end,[0]={TargetName="t",ValueString="v",GetPosition=function() return 1 end,GetValue=f}}}}
mpcprobe={mappings={script={SetHandleSysex=f}},timer={Start=f,Stop=f}}
dofile(arg[1]); mpcprobe.OnLoad()
for _,s in ipairs({"a","b","c /x","d x","w on","w off","l 0 0 3","s one","e 0 0","f 0 0 1","k 0 1","g n 36 0 0.5 240","h n","g n 36 0 0.5 240","v n 0.3","i t 1 Vol_x 0 0.5","u","j","m","n","q /x"}) do mpcprobe.HandleMIDISysex("\x7D\x70"..s) end
