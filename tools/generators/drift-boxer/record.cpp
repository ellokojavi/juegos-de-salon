// Drift's boxer engine (the lab's `drift-boxer`): records public/drift/sounds/boxer.adpcm from Firing Order,
// a physical simulation of engines (MIT, (c) 2026 Meenic, https://github.com/Meenic/firing-order).
//
//   git clone https://github.com/Meenic/firing-order /tmp/firing-order && git -C /tmp/firing-order checkout e13553755c12
//   clang++ -O2 -std=c++17 -I/tmp/firing-order tools/generators/drift-boxer/record.cpp -o /tmp/record -framework AudioToolbox
//   /tmp/record public/drift/sounds/boxer.adpcm      (Linux: -pthread -ldl in place of the framework)
//
// It prints the index (where each piece starts, how long, its level): paste it into BOXER in
// public/drift/boxer.js. The file is one stream of 4-bit IMA ADPCM at 24 kHz, mono, low nibble first, so a
// page decodes it to the exact sample: the loops must stay in phase with each other to be blended.
//   loops  the Boxer Four Turbo held at 8 rev levels, at full throttle and at none; whole engine cycles, joined with a crossfade
//   shots  the Rally Five-cylinder's turbo flutter and three exhaust pops, each alone
#include <algorithm>
#include <array>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <filesystem>
#include <functional>
#include <memory>
#include <mutex>
#include <string>
#include <thread>
#include <vector>
#define private public
#define main fo_main
#include "firing-order.cpp"
#undef main
#undef private
using V = std::vector<double>;
static V dec(const V& x) { // 48k -> 24k, circular-safe callers pass padding
  const int T=63; double h[T], s=0; for(int i=0;i<T;i++){double t=i-(T-1)/2.;h[i]=(t==0?0.46:std::sin(PI*0.46*t)/(PI*t))*(0.42-0.5*std::cos(2*PI*i/(T-1))+0.08*std::cos(4*PI*i/(T-1)));s+=h[i];}
  V o; for(size_t n=0;n+T<=x.size();n+=2){double a=0;for(int i=0;i<T;i++)a+=h[i]/s*x[n+i];o.push_back(a);} return o; }
static double one(Engine&e,Studio&st,bool clean){ if(clean) for(auto&b:e.banks) b.fuel=0; float f[2]; st.render(e,f,1); return 0.5*(f[0]+f[1]); }
static const int LEAD=256; // each loop is led in by its own end: the coder needs a few samples to catch up, a click at the join
static std::vector<int> pcm;
static void put(const V&x){ for(double v:x) pcm.push_back((int)std::lround(clampd(v,-1,1)*32767)); }
static void save(const char*path){ // IMA ADPCM, the reference encoder
  static const int S[89]={7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767};
  static const int I[8]={-1,-1,-1,-1,2,4,6,8}; if(pcm.size()&1) pcm.push_back(0);
  int p=0,i=0; std::vector<unsigned char> o; for(size_t n=0;n<pcm.size();n++){ int st=S[i],d=pcm[n]-p,c=d<0?8:0; d=std::abs(d); int q=st>>3;
    if(d>=st){c|=4;d-=st;q+=st;} if(d>=st>>1){c|=2;d-=st>>1;q+=st>>1;} if(d>=st>>2){c|=1;q+=st>>2;}
    p=std::max(-32768,std::min(32767,c&8?p-q:p+q)); i=std::max(0,std::min(88,i+I[c&7])); if(n&1) o.back()|=c<<4; else o.push_back(c); }
  FILE*f=std::fopen(path,"wb"); std::fwrite(o.data(),1,o.size(),f); std::fclose(f); }
int main(int c,char**v){ if(c<2) return 1; flushDenormals(); auto specs=makeEngines(); EngineSpec sp=specs[10], rally=specs[8];   // Boxer Four Turbo, Rally Five-cylinder
  EngineSpec q=sp; q.crackle=0; size_t off=0; double envTop=0,gainTop=0;
  std::printf("{\"name\":\"%s\",\"idle\":%g,\"redline\":%g,\"loops\":[",sp.name.c_str(),sp.idle,sp.redline);
  const int K=8; double lo=sp.idle*1.08,hi=sp.redline*0.97; bool first=true;
  for(int load=1;load>=0;--load) for(int k=0;k<K;++k){
    double r=lo*std::pow(hi/lo,k/double(K-1)); int cyc=(int)std::lround(24000*120/r); r=24000.*120/cyc;
    Engine e(q); Studio st; st.volume=0.9; e.warmStart(); e.holdRpm=true; e.heat=0.8; e.omega=r*2*PI/60;
    e.gasTarget=e.pedal=load; if(!load&&k<2) e.idleTrim=0.03;
    for(int i=0;i<RATE*3;i++) one(e,st,true);
    double last=e.thetaDeg; for(;;){ one(e,st,true); if(e.thetaDeg<last)break; last=e.thetaDeg; }
    int N=std::max(4,(int)std::lround(1.2*24000/cyc)), L=N*cyc, X=std::max(1,(int)std::lround(0.08*24000/cyc))*cyc;
    V x; for(int i=0;i<2*(L+X)+64;i++) x.push_back(one(e,st,true));
    V y=dec(x), o(y.begin(),y.begin()+L); for(int i=0;i<X;i++){double w=i/double(X); o[i]=y[i]*w+y[L+i]*(1-w);}
    if(load&&k==K-2){envTop=st.env;gainTop=st.gain;}
    double rms=0;for(double a:o)rms+=a*a; put(V(o.end()-LEAD,o.end())); off+=LEAD; put(o);
    std::printf("%s{\"on\":%d,\"rpm\":%.3f,\"at\":%zu,\"n\":%d,\"rms\":%.3f}",first?"":",",load,r,off,L,std::sqrt(rms/L)); first=false; off+=L; }
  std::printf("],\"shots\":["); first=true;
  auto shot=[&](const char*kind,const V&x){ V y=dec(x); int F=1200; for(int i=0;i<F;i++) y[y.size()-1-i]*=i/double(F); put(y); double p=0;for(double a:y)p=std::max(p,std::fabs(a));
    std::printf("%s{\"kind\":\"%s\",\"at\":%zu,\"n\":%zu,\"peak\":%.3f}",first?"":",",kind,off,y.size(),p); first=false; off+=y.size(); };
  sp=rally;
  { // the valve alone, no engine behind it
    Engine e(sp); Studio st; st.volume=0.9; e.turbo=0.9; e.thr=0; e.bovT=sp.bov==Valve::BlowOff?0.55:0.95; e.bovAmp=1; double acc=0; V x;
    for(int i=0;i<RATE*0.9;i++){ double s=0; for(int j=0;j<2;j++){e.turbo-=e.turbo*DT/0.5; s+=e.blowerSound();} acc=s/2; x.push_back(acc*0.55*gainTop*0.9*1.15);} shot("valve",x); }
  for(int n=0;n<3;n++){ // pops alone, through the engine's own exhaust pipes
    Engine e(sp); Studio st; st.volume=0.9; for(int i=0;i<=n*977;i++) e.rng.uni(); e.ignition=false; e.holdRpm=true; e.omega=1; e.heat=1; for(auto&b:e.banks) b.fuel=0;
    for(int i=0;i<4800;i++){st.env=envTop;st.gain=gainTop;one(e,st,true);}
    for(auto&b:e.banks) b.fuel=e.Vd*1.2*5; V x; for(int i=0;i<RATE*0.5;i++){st.env=envTop;st.gain=gainTop;e.heat=1;x.push_back(one(e,st,false));} shot("pop",x); }
  std::printf("]}\n"); save(v[1]); }
