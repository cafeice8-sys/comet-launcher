  // ===================== ดินแดนวงนอก =====================
  auto newArrive=[&](int j,int x,int z,int st,int dz){arrive(NZ+j,x,z,st);RD_.push_back({NZ+j,x,z+dz});};
  // เมืองขั้นบันได 3 ชั้น: D=1 หันใต้, -1 หันเหนือ
  auto tiered=[&](const Sat&s,int D,const int*RR_,const int*Y,int y0,int st,int wallH,u32 sd,int tw,int kind){int X=s.x;auto cz=[&](int i){return s.z-D*8*i;};
    for(int i=0;i<3;i++){int R=RR_[i],c=cz(i);for(int z=-R-14;z<=R+14;z++)for(int x=-R-14;x<=R+14;x++){float d=hypotf(x,z);if(d<=R+12&&inW(X+x,c+z)){size_t k=gi(X+x,c+z);if(d<=R+3)Pt[k]=P_YARD;occ[k]=d>R-6;}}}
    sty(X,s.z,RR_[0]+10,st);float A=D>0?PI:0;
    for(int i=0;i<3;i++){int R=RR_[i],c=cz(i),y=Y[i];TW.push_back({X,c,y,i==2?R:12,st});if(wallH&&i<2)add(X-R-4,c-R-4,X+R+4,c+R+4,[=]{ringwall(X,c,y,R,wallH,3,CS[st],1,13,A);});
      if(i<2){int r2=RR_[i+1]+(D*8),mid=(R+RR_[i+1])/2+4;(void)r2;ringst(X,c,RR_[i+1]+13,2.2f,P_STREET);int n=8;for(int q=0;q<n;q++)street(X,c,q*2*PI/n+PI/8,RR_[i+1]+12,R-8,1,P_STREET);street(X,c,A,RR_[i+1]-4,R-2,6,P_STREET);disk(X,c+D*(mid),11,P_PLAZA,true);}}
    // ทางขึ้น
    int zt[4]={cz(0)+D*(RR_[0]+92),cz(0)+D*(RR_[0]-4),0,0};{int za=zt[0],zb=zt[1],ya=y0,yb=Y[0];add(X-14,min(za,zb)-2,X+14,max(za,zb)+2,[=]{viaduct(X,za,ya,X,zb,yb,6);});for(int z=min(za,zb);z<=max(za,zb);z++)for(int x=-10;x<=10;x++)occ[gi(X+x,z)]=1;}
    for(int i=0;i<2;i++){int za=cz(i)+D*(RR_[i+1]+34),zb=cz(i+1)+D*(RR_[i+1]-4),ya=Y[i],yb=Y[i+1];add(X-12,min(za,zb)-2,X+12,max(za,zb)+2,[=]{viaduct(X,za,ya,X,zb,yb,4);});for(int z=min(za,zb);z<=max(za,zb);z++)for(int x=-8;x<=8;x++)occ[gi(X+x,z)]=1;}
    int c2=cz(2),y2=Y[2];
    if(kind==0){for(int z=-RR_[2];z<=RR_[2];z++)for(int x=-RR_[2];x<=RR_[2];x++)if(hypotf(x,z)<RR_[2]-4)Pt[gi(X+x,c2+z)]=P_PLAZA;soft(X,c2,RR_[2]);add(X-62,c2-62,X+62,c2+62,[=]{castle(X,c2,y2+1,D>0?2:0,CS[st],sd,s.th);});}
    else{disk(X,c2,RR_[2]-4,P_PLAZA,true);int zz=c2-D*10;add(X-34,zz-34,X+34,zz+34,[=]{pagoda(X,zz,y2,9);});for(int q=-1;q<=1;q+=2){int xx=X+q*28,z3=c2+D*14;add(xx-22,z3-22,xx+22,z3+22,[=]{pagoda(xx,z3,y2,3);});}}
    // หอรอบชั้น
    for(int i=0;i<2;i++){int R=RR_[i],n=kind?tw-5-i*2:tw-i*2,c=cz(i),y=Y[i];if(kind==0)for(int k=0;k<n;k++){float a=A+(k+.5f)*2*PI/n+(kind?0:.05f);int x=X+roundf(sinf(a)*(R-6)),z=c+roundf(-cosf(a)*(R-6));if(fabsf(remainderf(a-A,2*PI))<.22f)continue;int rr=4+(k%3==0),h=18+(h2(k,i,sd)%16);soft(x,z,9);add(x-10,z-10,x+10,z+10,[=]{rtower(x,z,y,rr,h,CS[st],rr*3+5);});}
      else for(int k=0;k<n;k++){float a=A+(k+.5f)*2*PI/n;if(fabsf(remainderf(a-A,2*PI))<.34f)continue;int x=X+roundf(sinf(a)*(R-15)),z=c+roundf(-cosf(a)*(R-15));soft(x,z,13);int t=2+(k+i)%3;add(x-22,z-22,x+22,z+22,[=]{pagoda(x,z,y,t);});}}
    nh+=fillHouses(X,cz(1),Y[1],RR_[1]-10,st,24000,sd+1,3,true);deco(X,cz(1),Y[1],RR_[1]-9,st,7000,sd+2);soft(X,cz(1),RR_[1]+2);
    nh+=fillHouses(X,cz(0),Y[0],RR_[0]-10,st,42000,sd+3,3,true);deco(X,cz(0),Y[0],RR_[0]-9,st,12000,sd+4);};
  // ----- เมืองผาอินทรี / เมืองหมอก / เมืองเจดีย์หิมะ
  {const int R1[3]={150,104,66},Y1[3]={98,117,135};tiered(SAT[1],-1,R1,Y1,76,18,0,1701,6,0);newArrive(1,SAT[1].x,SAT[1].z-150-116,18,15);hamlet(-1090,1530,46,18,0,1711,3);hamlet(-1500,1500,44,18,0,1721,3);
   const int R2[3]={142,100,66},Y2[3]={92,108,124};tiered(SAT[2],1,R2,Y2,74,17,8,1801,16,0);newArrive(2,SAT[2].x,SAT[2].z+142+112,17,15);hamlet(-690,-1660,46,17,0,1811,3);hamlet(-1190,-1690,44,17,0,1821,1);
   const int R3[3]={132,88,46},Y3[3]={102,120,138};tiered(SAT[3],1,R3,Y3,82,19,0,1901,12,1);newArrive(3,SAT[3].x,SAT[3].z+132+112,19,15);for(int k=0;k<7;k++){int zz=SAT[3].z+132+96+0*k;(void)zz;}hamlet(250,-1840,42,19,0,1911,4);}
  // ----- ทุ่งคริสตัลสีรุ้ง
  {int X=SAT[0].x,ZZ=SAT[0].z,y=76;res(X,ZZ,200,P_NONE);add(X-200,ZZ-200,X+200,ZZ+200,[=]{crystalGround(X,ZZ,y);});static const int RB_[11]={6,0,8,1,2,3,4,5,9,10,7};
    crystal2(X,ZZ,y);Rng q(1650);int n=0;for(int iz=-13;iz<=13;iz++)for(int ix=-11;ix<=11;ix++){int x=ix*16+q.i(-1,1),z=iz*14+q.i(-1,1);if(hypotf(x,z)>184||hypotf(x,z)<44||abs(abs(x)-88)<9||abs(abs(z)-91)<8||abs(x)<8||abs(z)<7)continue;int p=RB_[(ix+11)/2>10?10:(ix+11)/2];float s=q.i(9,20);u32 sd=q.nx();int m=s*1.2f+4;add(X+x-m,ZZ+z-m,X+x+m,ZZ+z+m,[=]{crystal(X+x,ZZ+z,y,s,p,sd);});n++;}fprintf(stderr,"crystal garden %d\n",n);newArrive(0,X-175-55,ZZ,15,16);}
  // ----- หุบเขาใบไม้เพลิง: น้ำตกสองสาย เจดีย์บนผา หมู่บ้านโคมไฟ
  {int X=1130,ZZ=-1840;for(int k=0;k<2;k++){int wx=k?1000:1230,wz=k?-1990:-2010;int by=k?74:75;flat(wx,wz+48,44,30,by,-1);res(wx,wz,66,P_NONE);soft(wx,wz+52,34);waterfallCliff(wx,wz);}
    hamlet(X-20,ZZ+20,54,9,0,2001,4);static const int PG[5][3]={{1115,-1990,6},{1320,-1900,5},{905,-1900,5},{1290,-1700,4},{960,-1720,4}};for(auto&p:PG){int x=p[0],z=p[1],t=p[2];int y=lvl(x,z,18)+10;flat(x,z,21,12,y,-1);res(x,z,23,P_YARD);add(x-28,z-28,x+28,z+28,[=]{pagoda(x,z,y,t);});}
    for(int k=0;k<7;k++){int zz=ZZ+90+k*8;add(X-28,zz-3,X-12,zz+3,[=]{torii(X-20,zz,GY(X-20,zz),0,4);});}newArrive(4,X-20,ZZ+175,9,15);}
  // ----- นครขาวริมทะเล
  {int X=SAT[5].x,ZZ=SAT[5].z,y=90;for(int f=0;f<2;f++){int dx=f?-52:52,dz=f?44:-46;(void)0;res(X+dx,ZZ+dz,21,P_YARD);}city(X,ZZ,y,118,20,0,3,2101,1);for(int f=0;f<2;f++){int x=X+(f?-52:52),z=ZZ+(f?44:-46);res(x,z,21,P_YARD);add(x-34,z-34,x+34,z+34,[=]{dome(x,z,y,12,CS[20],"dawnoftimebuilder:blue_painted_stone","gold_block",4);});}
    fillCity(X,ZZ,y,118,20,3,2105,7);{int x=X+44,z=ZZ+52;(void)x;(void)z;}newArrive(5,X-160,ZZ-60,20,15);}
  // ----- หุบเขาไดโนเสาร์
  {int X=SAT[6].x,ZZ=SAT[6].z;auto pl=[&](int dx,int dz,int r){int x=X+dx,z=ZZ+dz;int y=lvl(x,z,r);flat(x,z,r,22,y,-1);res(x,z,r-6,P_NONE);soft(x,z,r+16);return y;};
    {int y=pl(-70,-60,62);sauropod(X-70,ZZ-60,y,.7f,1.f,0);}{int y=pl(60,-110,46);sauropod(X+60,ZZ-110,y,2.4f,.72f,1);}{int y=pl(70,40,44);trex(X+70,ZZ+40,y,-1.9f,1.f);}{int y=pl(-40,110,34);trike(X-40,ZZ+110,y,1.1f,1.f);}{int y=pl(-130,60,34);trike(X-130,ZZ+60,y,2.6f,.8f);}
    for(int k=0;k<4;k++){int x=X-60+k*52,z=ZZ-20+(k%2?70:-50);ptero(x,z,168+k*11,k*1.4f,1.f);}{int g=lvl(X+130,ZZ+130,10);dragonSkull(X+130,ZZ+130,g,2.4f,1.5f);soft(X+130,ZZ+130,56);}hamlet(X+150,ZZ-10,42,11,0,2201,3);newArrive(6,X+20,ZZ+185,11,15);}
  // ----- โคมไผ่ทองรอบทะเลสาบซากุระ
  for(int i=0;i<34;i++){float a=i*2*PI/34;int x=760+roundf(cosf(a)*168),z=-470+roundf(sinf(a)*168);if(HM(x,z)<SEA+1)continue;int y=GY(x,z);add(x-5,z-5,x+5,z+5,[=]{lampTorii(x,z,y,fabsf(cosf(a))>.7f);});}
  for(int i=0;i<7;i++)for(int s=-1;s<=1;s+=2){int x=760+s*9,z=-300+i*12;if(HM(x,z)<SEA+1)continue;int y=GY(x,z);add(x-5,z-5,x+5,z+5,[=]{lampTorii(x,z,y,true);});}
  // ----- ต้นไม้บนขั้นบันไดหลุมสวน
  {Rng q(640);int a=Z[9].lx,b=Z[9].lz;for(int k=0;k<420;k++){float t=q.f()*2*PI;int r=q.i(0,9);float rd=150-r*12-6;if(fabsf(remainderf(t,PI/4))*rd<6)continue;int x=a+cosf(t)*rd,z=b+sinf(t)*rd;u32 s=q.nx();float c=q.f();add(x-9,z-9,x+9,z+9,[=]{int y=GY(x,z);if(c<.62f)roundTree(x,y+1,z,s);else tree(T_BUSH,x,y+1,z,s);});}}
