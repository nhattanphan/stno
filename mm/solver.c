/* Finite-difference micromagnetics, one cell layer, same equations as mumax3 (double precision, CPU).
   LLG + exchange + full demag (Newell tensor, zero-padded FFT) + external + Oersted + Slonczewski torque. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <fftw3.h>
#define MU0 (4e-7*M_PI)
#define GAM 1.7595e11
typedef long double L;
static int NX,NY,PX,PY,NC; static double dx,dy,dz,Ms=8e5,A=1.3e-11,al=0.01;
static double *phi,*m,*k1,*k2,*k3,*k4,*mt; static int *act,nact;
static double *Kxx,*Kyy,*Kxy,*Kzz; static double *rb[3]; static fftw_complex *cb[3]; static fftw_plan pf[3],pi[3];
static double Bx,By,Bz,aJ,pz=1,*Boe; 
static L fN(L x,L y,L z){x=fabsl(x);y=fabsl(y);z=fabsl(z);L R=sqrtl(x*x+y*y+z*z),r=0;
  if(x*x+z*z>0)r+=y/2*(z*z-x*x)*asinhl(y/sqrtl(x*x+z*z)); if(x*x+y*y>0)r+=z/2*(y*y-x*x)*asinhl(z/sqrtl(x*x+y*y));
  if(x>0&&R>0)r-=x*y*z*atanl(y*z/(x*R)); return r+(2*x*x-y*y-z*z)*R/6;}
static L gN(L x,L y,L z){L R=sqrtl(x*x+y*y+z*z),r=0; z=fabsl(z);
  if(x*x+y*y>0)r+=x*y*z*asinhl(z/sqrtl(x*x+y*y)); if(y*y+z*z>0)r+=y/6*(3*z*z-y*y)*asinhl(x/sqrtl(y*y+z*z)); if(x*x+z*z>0)r+=x/6*(3*z*z-x*x)*asinhl(y/sqrtl(x*x+z*z));
  if(z>0&&R>0)r-=z*z*z/6*atanl(x*y/(z*R)); if(y!=0&&R>0)r-=z*y*y/2*atanl(x*z/(y*R)); if(x!=0&&R>0)r-=z*x*x/2*atanl(y*z/(x*R)); return r-x*y*R/3;}
static double tens(L(*f)(L,L,L),L X,L Y,L Z,L a,L b,L c){static const int w[3]={-1,2,-1};L s=0;for(int i=0;i<3;i++)for(int j=0;j<3;j++)for(int k=0;k<3;k++)s+=w[i]*w[j]*w[k]*f(X+(i-1)*a,Y+(j-1)*b,Z+(k-1)*c);return (double)(s/(4*M_PIl*a*b*c));}
static void setup(){NC=NX*NY;PX=2*NX;PY=2*NY;int NK=PY*(PX/2+1);
  phi=calloc(NC,8);m=calloc(3*NC,8);mt=calloc(3*NC,8);k1=calloc(3*NC,8);k2=calloc(3*NC,8);k3=calloc(3*NC,8);k4=calloc(3*NC,8);act=malloc(NC*4);Boe=calloc(2*NC,8);
  for(int c=0;c<3;c++){rb[c]=fftw_malloc(8*PX*PY);cb[c]=fftw_malloc(sizeof(fftw_complex)*NK);pf[c]=fftw_plan_dft_r2c_2d(PY,PX,rb[c],cb[c],FFTW_MEASURE);pi[c]=fftw_plan_dft_c2r_2d(PY,PX,cb[c],rb[c],FFTW_MEASURE);}
  double**K[4]={&Kxx,&Kyy,&Kxy,&Kzz};double nm=1e9;L a=dx*nm,b=dy*nm,c=dz*nm;
  for(int q=0;q<4;q++){*K[q]=malloc(8*NK);memset(rb[0],0,8*PX*PY);for(int j=-NY+1;j<NY;j++)for(int i=-NX+1;i<NX;i++){L X=i*a,Y=j*b;double v,r=sqrtl(X*X+Y*Y);
      if(r>60*a){double V=a*b*c/(4*M_PI*r*r*r);v=q==0?V*(1-3*X*X/(r*r)):q==1?V*(1-3*Y*Y/(r*r)):q==2?V*(-3*X*Y/(r*r)):V;}
      else v=q==0?tens(fN,X,Y,0,a,b,c):q==1?tens(fN,Y,X,0,b,a,c):q==2?tens(gN,X,Y,0,a,b,c):tens(fN,0,Y,X,c,b,a);
      rb[0][((j+PY)%PY)*PX+(i+PX)%PX]=v;}
    if(q==0||q==3||q==1)fprintf(stderr,"N%d self %.6f\n",q,rb[0][0]);
    fftw_execute(pf[0]);for(int k=0;k<NK;k++)(*K[q])[k]=cb[0][k][0]/(PX*(double)PY);}
}
static void geomdone(){nact=0;for(int i=0;i<NC;i++)if(phi[i]>0)act[nact++]=i;}
static void rhs(double*M,double*k){int NK=PY*(PX/2+1);
  for(int c=0;c<3;c++){memset(rb[c],0,8*PX*PY);for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){int n=j*NX+i;rb[c][j*PX+i]=phi[n]*M[3*n+c];}fftw_execute(pf[c]);}
  for(int q=0;q<NK;q++){double xr=cb[0][q][0],xi=cb[0][q][1],yr=cb[1][q][0],yi=cb[1][q][1];
    cb[0][q][0]=Kxx[q]*xr+Kxy[q]*yr;cb[0][q][1]=Kxx[q]*xi+Kxy[q]*yi;cb[1][q][0]=Kxy[q]*xr+Kyy[q]*yr;cb[1][q][1]=Kxy[q]*xi+Kyy[q]*yi;cb[2][q][0]*=Kzz[q];cb[2][q][1]*=Kzz[q];}
  for(int c=0;c<3;c++)fftw_execute(pi[c]);
  double ex=2*A/Ms/(dx*dx),ey=2*A/Ms/(dy*dy),ms=MU0*Ms,g=-GAM/(1+al*al);
  for(int a=0;a<nact;a++){int n=act[a],i=n%NX,j=n/NX;double*u=M+3*n,B[3]={Bx+Boe[2*n],By+Boe[2*n+1],Bz};int p=j*PX+i;for(int c=0;c<3;c++)B[c]-=ms*rb[c][p];
    #define NB(cond,q,e) if((cond)&&phi[q]>0){double w=(e)*(phi[q]<phi[n]?phi[q]/phi[n]:1);B[0]+=w*(M[3*(q)]-u[0]);B[1]+=w*(M[3*(q)+1]-u[1]);B[2]+=w*(M[3*(q)+2]-u[2]);}
    NB(i>0,n-1,ex)NB(i<NX-1,n+1,ex)NB(j>0,n-NX,ey)NB(j<NY-1,n+NX,ey)
    if(aJ!=0){B[0]+=aJ*u[1]*pz;B[1]-=aJ*u[0]*pz;}
    double cx=u[1]*B[2]-u[2]*B[1],cy=u[2]*B[0]-u[0]*B[2],cz=u[0]*B[1]-u[1]*B[0];
    k[3*n]=g*(cx+al*(u[1]*cz-u[2]*cy));k[3*n+1]=g*(cy+al*(u[2]*cx-u[0]*cz));k[3*n+2]=g*(cz+al*(u[0]*cy-u[1]*cx));}}
static void step(double h){rhs(m,k1);
  #define ST(kk,f) for(int a=0;a<nact;a++){int n=3*act[a];for(int c=0;c<3;c++)mt[n+c]=m[n+c]+(f)*h*kk[n+c];}
  ST(k1,.5)rhs(mt,k2);ST(k2,.5)rhs(mt,k3);ST(k3,1)rhs(mt,k4);
  for(int a=0;a<nact;a++){int n=3*act[a];double s=0;for(int c=0;c<3;c++){m[n+c]+=h/6*(k1[n+c]+2*k2[n+c]+2*k3[n+c]+k4[n+c]);s+=m[n+c]*m[n+c];}s=1/sqrt(s);for(int c=0;c<3;c++)m[n+c]*=s;}}
static void avg(double*o){double w=0;o[0]=o[1]=o[2]=0;for(int a=0;a<nact;a++){int n=act[a];w+=phi[n];for(int c=0;c<3;c++)o[c]+=phi[n]*m[3*n+c];}for(int c=0;c<3;c++)o[c]/=w;}
static double core(double*x,double*y){int b=-1;double v=0;for(int a=0;a<nact;a++){int n=act[a];if(fabs(m[3*n+2])>v){v=fabs(m[3*n+2]);b=n;}}double s=0,X=0,Y=0;int bi=b%NX,bj=b/NX;
  for(int j=bj-4;j<=bj+4;j++)for(int i=bi-4;i<=bi+4;i++){if(i<0||j<0||i>=NX||j>=NY)continue;int n=j*NX+i;if(phi[n]<=0)continue;double w=m[3*n+2]*(m[3*b+2]>0?1:-1)-.25;if(w<=0)continue;s+=w;X+=w*(i+.5-NX/2.);Y+=w*(j+.5-NY/2.);}
  *x=s>0?X/s*dx:0;*y=s>0?Y/s*dy:0;return m[3*b+2];}
static void disk(double R){for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){int c=0;for(int a=0;a<12;a++)for(int b=0;b<12;b++){double X=(i+(a+.5)/12-NX/2.)*dx,Y=(j+(b+.5)/12-NY/2.)*dy;if(X*X+Y*Y<R*R)c++;}double f=c/144.;phi[j*NX+i]=f<.2?0:f;}geomdone();}
static void vortex(double cx,double cy,int p,int ch){for(int a=0;a<nact;a++){int n=act[a];double X=(n%NX+.5-NX/2.)*dx-cx,Y=(n/NX+.5-NY/2.)*dy-cy,r=hypot(X,Y)+1e-12,z=exp(-r*r/(1.5e-8*1.5e-8)),q=sqrt(1-z*z);m[3*n]=-ch*Y/r*q;m[3*n+1]=ch*X/r*q;m[3*n+2]=p*z;}}
static void frame(FILE*f){if(getenv("F32")){for(int n=0;n<NC;n++){float b[3]={0,0,0};if(phi[n]>0)for(int c=0;c<3;c++)b[c]=m[3*n+c];fwrite(b,4,3,f);}return;}for(int n=0;n<NC;n++){signed char b[3]={0,0,0};if(phi[n]>0)for(int c=0;c<3;c++)b[c]=(signed char)lrint(127*m[3*n+c]);fwrite(b,1,3,f);}}
int main(int c,char**v){fftw_set_timelimit(5);
  if(!strcmp(v[1],"sp4")){NX=128;NY=32;dx=500e-9/NX;dy=125e-9/NY;dz=3e-9;setup();for(int i=0;i<NC;i++)phi[i]=1;geomdone();for(int i=0;i<NC;i++){m[3*i]=1/sqrt(1.02);m[3*i+1]=.1/sqrt(1.02);m[3*i+2]=.1/sqrt(1.02);}
    double h=6e-13;al=.5;for(int q=0;q<40;q++){double b=q<39?1.0*pow(1-q/39.,3):0;Bx=By=Bz=b/sqrt(3);for(int s=0;s<(q==39?4000:300);s++)step(h);}double a[3];avg(a);fprintf(stderr,"s-state %.4f %.4f %.4f (reference 0.967 0.125 0)\n",a[0],a[1],a[2]);al=.02;Bx=-24.6e-3;By=4.3e-3;Bz=0;double p=a[0];for(int s=0;s<1700;s++){step(h);avg(a);if(p>0&&a[0]<=0)fprintf(stderr,"first <mx>=0 at %.4f ns (published about 0.137-0.138)\n",(s+1)*h*1e9);p=a[0];}return 0;}
  double R=atof(v[2])*1e-9;dz=atof(v[3])*1e-9;NX=NY=atoi(v[4]);dx=dy=2*R*1.02/NX;setup();disk(R);double h=2.2/(GAM*2*A/Ms*8/(dx*dx)+GAM*MU0*Ms);
  if(!strcmp(v[1],"osc")){ /* R L N I(mA) s0 tmax(ns) P out */
    double I=atof(v[5])*1e-3,s0=atof(v[6]),T=atof(v[7])*1e-9,P=atof(v[8]),J=I/(M_PI*R*R);aJ=1.0545718e-34*P*J/(2*1.602e-19*Ms*dz);pz=-1;if(c>10)pz=atof(v[10]);
    double AL=al;al=.3;vortex(0,0,1,1);double sv=aJ;aJ=0;
    for(int n=0;n<NC;n++){double X=(n%NX+.5-NX/2.)*dx,Y=(n/NX+.5-NY/2.)*dy;Boe[2*n]=-MU0*J*Y/2;Boe[2*n+1]=MU0*J*X/2;}
    if(getenv("BZ")){Bz=atof(getenv("BZ"))*1e-3;}vortex(s0*R,0,1,1);for(int s=0;s<(int)(.12e-9/h);s++)step(h);al=AL;aJ=sv;
    char fn[200];sprintf(fn,"%s.tr",v[9]);FILE*t=fopen(fn,"w");sprintf(fn,"%s.fr",v[9]);FILE*f=fopen(fn,"wb");double nx=0,dts=c>11?atof(v[11])*1e-12:50e-12;long k=0;
    for(double tt=0;tt<T;tt+=h){if(tt>=nx){double a[3],x,y,z;avg(a);z=core(&x,&y);fprintf(t,"%.4f %.5f %.5f %.5f %.5f %.5f %.3f\n",tt*1e9,a[0],a[1],a[2],x/R,y/R,z);if(!(k%20))fflush(t);frame(f);nx+=dts;k++;}step(h);}
    fclose(t);fclose(f);fprintf(stderr,"h=%g ps\n",h*1e12);}
  if(!strcmp(v[1],"kick")){ /* vortex at rest, then a short in-plane field pulse. R L N Bpulse(mT) fwhm(ps) tmax(ns) dt(ps) out ; frames are float32 */
    double B0=atof(v[5])*1e-3,w=atof(v[6])*1e-12/2.3548,T=atof(v[7])*1e-9,dts=atof(v[8])*1e-12,AL=al;al=.5;vortex(0,0,1,1);for(double t=0;t<3e-9;t+=h)step(h);al=AL;
    char fn[200];sprintf(fn,"%s.tr",v[9]);FILE*t=fopen(fn,"w");sprintf(fn,"%s.f32",v[9]);FILE*f=fopen(fn,"wb");double nx=0,t0=3.5*w;
    for(double tt=0;tt<T;tt+=h){if(tt>=nx){double a[3],x,y,z;avg(a);z=core(&x,&y);fprintf(t,"%.4f %.5f %.5f %.5f %.5f %.5f %.3f\n",tt*1e9,a[0],a[1],a[2],x/R,y/R,z);for(int n=0;n<NC;n++){float b[3]={0,0,0};if(phi[n]>0)for(int c=0;c<3;c++)b[c]=m[3*n+c];fwrite(b,4,3,f);}nx+=dts;}
      double q=(tt-t0)/w;Bx=B0*exp(-q*q/2);step(h);}
    fclose(t);fclose(f);}
  if(!strcmp(v[1],"modes")){ /* small pulse on a vortex at rest, low damping: R L N dir(x|z) B(mT) fwhm(ps) tmax(ns) dt(ps) alpha out */
    double B0=atof(v[6])*1e-3,w=atof(v[7])*1e-12/2.3548,T=atof(v[8])*1e-9,dts=atof(v[9])*1e-12;al=.5;vortex(0,0,1,1);for(double t=0;t<5e-9;t+=h)step(h);al=atof(v[10]);
    char fn[200];sprintf(fn,"%s.f32",v[11]);FILE*f=fopen(fn,"wb");double nx=0,t0=3.5*w;
    for(double tt=0;tt<T;tt+=h){if(tt>=nx){for(int n=0;n<NC;n++){float b[3]={0,0,0};if(phi[n]>0)for(int c=0;c<3;c++)b[c]=m[3*n+c];fwrite(b,4,3,f);}nx+=dts;}
      double q=(tt-t0)/w,b=B0*exp(-q*q/2);if(v[5][0]=='z')Bz=b;else Bx=b;step(h);}fclose(f);}
  if(!strcmp(v[1],"rhv")){ /* start from the vortex: 0 -> +Bmax -> -Bmax. R L N Bmax step hold out */
    double Bm=atof(v[5]),st=atof(v[6]),hold=atof(v[7])*1e-9;al=.5;char fn[200];sprintf(fn,"%s.tr",v[8]);FILE*t=fopen(fn,"w");sprintf(fn,"%s.fr",v[8]);FILE*f=fopen(fn,"wb");vortex(0,0,1,1);double b=0;int up=1;
    for(;;){Bx=b*1e-3*cos(.0175);By=b*1e-3*sin(.0175);double tt=0;for(int e=1;tt<hold*8;tt+=h,e++){step(h);if(tt>hold&&!(e%50)){double mx=0;for(int a=0;a<nact;a++){int q=3*act[a];double d=k1[q]*k1[q]+k1[q+1]*k1[q+1]+k1[q+2]*k1[q+2];if(d>mx)mx=d;}if(sqrt(mx)<2e8)break;}}
      double a[3],x,y,z;avg(a);z=core(&x,&y);fprintf(t,"%.3f %.5f %.5f %.5f %.4f %.4f %.3f %.2f\n",b,a[0],a[1],a[2],x/R,y/R,z,tt*1e9);fflush(t);frame(f);
      if(up){b+=st;if(b>Bm+1e-6){up=0;b=Bm-st;}}else{b-=st;if(b<-Bm-1e-6)break;}}}
  if(!strcmp(v[1],"rh")){ /* R L N Bmax(mT) points thold(ns) out */
    double Bm=atof(v[5])*1e-3;int n=atoi(v[6]);double hold=atof(v[7])*1e-9;al=.5;char fn[200];sprintf(fn,"%s.tr",v[8]);FILE*t=fopen(fn,"w");sprintf(fn,"%s.fr",v[8]);FILE*f=fopen(fn,"wb");
    for(int a=0;a<nact;a++){int q=act[a];m[3*q]=.999;m[3*q+1]=.03;m[3*q+2]=.03;}
    for(int k=0;k<n;k++){double b=Bm-2*Bm*k/(n-1);Bx=b*cos(.0175);By=b*sin(.0175);double H=k?hold:3*hold;double tt=0;for(;tt<H*8;tt+=h){step(h);if(tt>H){static int e;if(!(++e%50)){double mx=0;for(int a=0;a<nact;a++){int q=3*act[a];double d=k1[q]*k1[q]+k1[q+1]*k1[q+1]+k1[q+2]*k1[q+2];if(d>mx)mx=d;}if(sqrt(mx)<2e8)break;}}}
      double a[3],x,y,z;avg(a);z=core(&x,&y);fprintf(t,"%.3f %.5f %.5f %.5f %.4f %.4f %.3f %.2f\n",b*1e3,a[0],a[1],a[2],x/R,y/R,z,tt*1e9);fflush(t);frame(f);}}
}
