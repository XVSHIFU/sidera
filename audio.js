// Synthesize quiet sustained harmonics and a short bell for each selection.
// Nothing plays or initializes until the listener turns sound on.
export class Music {
  enabled=false;
  async toggle(){
    if(!this.ctx){
      const Audio=window.AudioContext||window.webkitAudioContext;
      const c=this.ctx=new Audio();
      this.master=c.createGain();this.master.gain.value=.0001;this.master.connect(c.destination);
      [73.416,110,146.83,185,219.93,293.66,329.63,440.14].forEach((hz,index)=>{
        const voice=c.createOscillator(),level=c.createGain(),lfo=c.createOscillator(),depth=c.createGain(),pan=c.createStereoPanner();
        voice.frequency.value=hz;
        lfo.frequency.value=.033+index*.0076;
        level.gain.value=.10/(index*.4+1);
        depth.gain.value=level.gain.value*.94;
        lfo.connect(depth).connect(level.gain);
        pan.pan.value=((index%3)-1)*.56;
        voice.connect(level).connect(pan).connect(this.master);
        voice.start();lfo.start();
      });
    }
    const ctx=this.ctx;
    clearTimeout(this.timer);
    if(!this.enabled)await ctx.resume();
    this.enabled=!this.enabled;
    const t=ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(this.enabled?.48:.00001,t,this.enabled?.62:.13);
    if(!this.enabled)this.timer=setTimeout(()=>ctx.suspend().catch(()=>{}),850);
    else this.ring(0);
    return this.enabled
  }
  hush(){
    if(!this.transient)return;
    const b=this.transient,t=this.ctx.currentTime;
    b.gain.cancelScheduledValues(t);b.gain.setTargetAtTime(.0001,t,.05);
    this.transient=null
  }
  transit(ms,far){
    if(!this.enabled)return;
    this.hush();
    const c=this.ctx,b=this.transient=c.createGain(),a=c.currentTime,len=ms/1000;
    const count=Math.ceil(c.sampleRate*len),data=c.createBuffer(1,count,c.sampleRate);
    const samples=data.getChannelData(0);
    for(let i=0;i<count;i++)samples[i]=Math.random()*2-1;
    const src=c.createBufferSource(),filter=c.createBiquadFilter(),pan=c.createStereoPanner();
    src.buffer=data;filter.type='lowpass';filter.frequency.setValueAtTime(90,a);
    filter.frequency.exponentialRampToValueAtTime(800+far*770,a+len*.53);
    filter.frequency.exponentialRampToValueAtTime(115,a+len);
    pan.pan.setValueAtTime(-.52,a);pan.pan.linearRampToValueAtTime(.52,a+len);
    b.gain.setValueAtTime(.0001,a);b.gain.linearRampToValueAtTime(.21+far*.18,a+len*.46);
    b.gain.linearRampToValueAtTime(.0001,a+len);
    src.connect(filter).connect(pan).connect(b).connect(this.master);src.start();src.onended=()=>b.disconnect()
  }
  ring(i){
    if(!this.enabled)return;
    const c=this.ctx,hz=[293.66,329.63,369.99,440,493.88,587.33,659.25,739.99,880][i%9];
    [1,2.003,3.01].forEach((multiple,n)=>{
      const voice=c.createOscillator(),volume=c.createGain(),t=c.currentTime;
      voice.frequency.value=hz*multiple;voice.connect(volume).connect(this.master);
      volume.gain.setValueAtTime(.0001,t);volume.gain.exponentialRampToValueAtTime(.105/(n*3+1),t+.055);
      volume.gain.exponentialRampToValueAtTime(.0001,t+3.8-n*.73);
      voice.start(t);voice.stop(t+4);
    });
  }
}
