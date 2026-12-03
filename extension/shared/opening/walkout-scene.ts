import {
  ACESFilmicToneMapping, AmbientLight, BoxGeometry, BufferGeometry, CanvasTexture,
  Color, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute, FogExp2,
  Group, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PerspectiveCamera,
  PlaneGeometry, PointLight, Points, PointsMaterial, RingGeometry, Scene, Shape, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import {paintWalkoutCard,type WalkoutCardDetails} from './walkout-card-face';

interface SceneOptions {
  crest:string;
  accent:string;
  walkout:boolean;
  duration:number;
  economy?:boolean;
  artwork?:CanvasImageSource;
}

const ease=(start:number,end:number,t:number)=>MathUtils.smoothstep(t,start,end);

export function createWalkoutScene(canvas:HTMLCanvasElement,{crest,accent,walkout,duration,economy=false,artwork}:SceneOptions){
  const renderer=new WebGLRenderer({canvas,alpha:false,powerPreference:'low-power'});
  renderer.toneMapping=ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.24;
  const scene=new Scene();
  scene.background=new Color('#091016');
  scene.fog=new FogExp2('#101b24',.038);
  const camera=new PerspectiveCamera(54,1,.08,90);
  const fill=new AmbientLight('#a9bbce',1.15);
  const key=new DirectionalLight('#fff2dc',2.1);
  key.position.set(-5,8,-13);
  const gateLight=new PointLight('#e1ad69',14,16,2);
  gateLight.position.set(0,2.5,-5);
  const stageLight=new PointLight(accent,0,17,2);
  stageLight.position.set(0,3.5,-14);
  scene.add(fill,key,gateLight,stageLight);

  const unitBox=new BoxGeometry(1,1,1);
  const materials=[
    new MeshLambertMaterial({color:'#323c44'}),
    new MeshLambertMaterial({color:'#141e26'}),
    new MeshLambertMaterial({color:'#879298'}),
    new MeshLambertMaterial({color:'#60442b'}),
    new MeshLambertMaterial({color:'#142923'}),
  ];
  const [stone,steel,metal,bronze,grass]=materials;
  const white=new MeshBasicMaterial({color:'#fff2d3',toneMapped:false});
  const blue=new MeshBasicMaterial({color:'#a7d2e5',toneMapped:false});
  const revealGold=new MeshBasicMaterial({color:walkout?'#ffd898':'#d7efff',toneMapped:false});
  const entryLight=new MeshBasicMaterial({color:'#f4b77f',toneMapped:false});
  const box=(parent:Group|Scene,material:typeof stone|typeof white,x:number,y:number,z:number,w:number,h:number,d:number)=>{
    const mesh=new Mesh(unitBox,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    parent.add(mesh);
    return mesh;
  };

  // The tunnel has a continuous floor and repeated steel ribs that the camera passes.
  box(scene,stone,0,-.19,1.7,6.5,.36,19);
  box(scene,steel,0,-.015,1.7,2.7,.03,19);
  box(scene,steel,0,4.21,1.7,6.5,.25,19);
  const runners:Mesh[]=[];
  for(const side of [-1,1]){
    box(scene,stone,side*3.13,2.04,1.7,.26,4.15,19);
    box(scene,metal,side*2.85,.31,1.7,.055,.052,19);
    box(scene,bronze,side*3.0,1.25,1.7,.025,.16,19);
    for(let bay=0;bay<8;bay++){
      const z=9.4-bay*2.32;
      box(scene,steel,side*2.97,2.08,z,.28,4.17,.33);
      box(scene,metal,side*2.81,3.58,z,.10,.42,.56).rotation.z=side*.27;
      box(scene,blue,side*2.82,1.25,z,.06,.14,.68);
      runners.push(box(scene,blue,side*2.35,.01,z,.055,.022,.78));
      box(scene,metal,side*1.56,4.06,z,.72,.11,.28);
      box(scene,white,side*1.56,3.997,z,.5,.025,.17);
    }
  }

  const gateZ=-7.2;
  box(scene,steel,0,4.21,gateZ,6.68,.38,.56);
  const portal=new Group();
  scene.add(portal);
  for(const side of [-1,1]){
    // Inset fixtures trace a second threshold beyond the moving doors.
    box(portal,entryLight,side*2.73,1.99,gateZ-.9,.065,3.78,.065);
    box(portal,entryLight,side*1.48,3.85,gateZ-.9,2.4,.064,.065);
    box(portal,entryLight,side*2.73,.026,gateZ-1.27,.066,.055,.72);
  }
  const doors=[-1,1].map(side=>{
    const door=new Group();
    box(door,steel,0,2.03,0,2.97,4.04,.24);
    box(door,metal,0,2.03,.12,2.72,3.8,.04);
    box(door,steel,0,2.03,.15,2.53,3.61,.04);
    for(const height of [.58,1.12,2.88,3.42]){
      box(door,bronze,0,height,.18,2.35,.10,.045);
    }
    box(door,white,-side*1.43,2.03,.17,.032,3.8,.026);
    scene.add(door);
    door.position.set(side*1.5,0,gateZ);
    return {door,side};
  });

  box(scene,grass,0,-.18,-24,44,.34,36);
  box(scene,stone,0,-.035,-12,7.1,.10,11.1);
  box(scene,bronze,0,-.025,-17.5,6,.14,3.5);
  box(scene,steel,0,.075,-17.5,5.82,.16,3.32);
  const stadium=new Group();
  scene.add(stadium);
  const pitchMark=new MeshLambertMaterial({color:'#778b76'});
  const circleGeometry=new RingGeometry(3.9,4,48);
  const centerCircle=new Mesh(circleGeometry,pitchMark);
  centerCircle.rotation.x=-Math.PI/2;
  centerCircle.position.set(0,.013,-27);
  stadium.add(centerCircle);
  box(stadium,pitchMark,0,.013,-27,32,.013,.09);
  const revealLights=new Group();
  scene.add(revealLights);
  const lightCrown=new Group();
  scene.add(lightCrown);
  for(const side of [-1,1]){
    box(scene,white,side*2.78,.17,-17.5,.035,.035,3.16);
    box(scene,bronze,side*3.44,.04,-12.6,.09,.08,8.15);
    // Composed around the card so the lighting reads on narrow screens as well.
    for(let index=0;index<4;index++){
      const x=side*(1.42+index*.43);
      box(revealLights,revealGold,x,.90+index*.22,-19.7,.055,1.14+index*.42,.055).rotation.z=-side*.17;
      box(revealLights,blue,side*(1.04+index*.47),.026,-16.22,.27,.045,.07);
    }
    for(let index=0;index<3;index++){
      box(revealLights,revealGold,side*(2.19+index*.44),3.72+index*.24,-21.7,.29,.115,.10);
    }
    for(let index=0;index<4;index++){
      const x=side*(1.5+index*.37);
      box(lightCrown,revealGold,x,2.90+index*.24,-19.62,.032,.36,.037).rotation.z=-side*.45;
    }
    for(let row=0;row<5;row++){
      box(stadium,row%2===0?stone:steel,side*(12+row*1.22),.51+row*.60,-28,2,1.2+row*1.2,32);
      box(stadium,blue,side*(11.1+row*1.22),1.13+row*1.2,-28,.038,.045,32);
    }
    const mast=box(stadium,steel,side*10.7,4.1,-25,.32,8.2,.32);
    mast.rotation.z=side*.14;
    for(let lamp=0;lamp<6;lamp++)box(stadium,white,side*10.35+(lamp%3)*.43,8.15+Math.floor(lamp/3)*.36,-24.95,.31,.23,.18);
    // A second bank follows each stand, so floodlights frame the card even on portrait screens.
    for(let lamp=0;lamp<6;lamp++){
      const x=side*(4.4+lamp*.62);
      box(revealLights,steel,x,5.53,-27.2,.48,.24,.34);
      box(revealLights,revealGold,x,5.46,-27.01,.36,.11,.055);
    }
  }
  for(let row=0;row<5;row++){
    box(stadium,row%2===0?stone:steel,0,.75+row*.62,-37-row*.95,32,1.5+row*1.24,1.6);
    box(stadium,white,0,1.5+row*1.24,-36.15-row*.95,32,.032,.032);
  }

  const pack=new Group();
  const packFace=box(pack,steel,0,0,0,1.08,1.37,.12);
  packFace.rotation.z=-.12;
  const packMark=box(pack,bronze,0,0,.065,.83,1.14,.025);
  packMark.rotation.z=-.12;
  const packSeam=box(pack,white,0,0,.085,.027,1.06,.02);
  packSeam.rotation.z=-.12;
  scene.add(pack);

  // Batch architecture by material, keeping each moving door and the pack in its own group.
  const instances:InstancedMesh[]=[];
  const runnerSet=new Set(runners);
  for(const parent of [scene,stadium,portal,revealLights,lightCrown,pack,...doors.map(({door})=>door)]){
    const batches=new Map<typeof stone|typeof white,Mesh[]>();
    for(const child of parent.children){
      if(!(child instanceof Mesh)||child.geometry!==unitBox||runnerSet.has(child))continue;
      const material=child.material as typeof stone|typeof white;
      const batch=batches.get(material)??[];
      batch.push(child);batches.set(material,batch);
    }
    for(const [material,batch] of batches){
      if(batch.length<2)continue;
      const combined=new InstancedMesh(unitBox,material,batch.length);
      batch.forEach((mesh,index)=>{mesh.updateMatrix();combined.setMatrixAt(index,mesh.matrix);});
      parent.remove(...batch);parent.add(combined);instances.push(combined);
    }
  }
  const runway=new InstancedMesh(unitBox,blue,runners.length);
  for(let i=0;i<runners.length/2;i++){
    for(const side of [0,1]){
      const light=runners[i+side*runners.length/2];
      light.updateMatrix();runway.setMatrixAt(i*2+side,light.matrix);
    }
  }
  // Bounds must cover all lights even while only a prefix of the instances is visible.
  runway.computeBoundingSphere();
  scene.remove(...runners);scene.add(runway);instances.push(runway);

  const card=new Group();
  const outline=new Shape();
  outline.moveTo(-.86,1.11);outline.lineTo(-.68,1.32);outline.lineTo(.68,1.32);
  outline.lineTo(.86,1.11);outline.lineTo(.86,-1.04);outline.lineTo(.62,-1.32);
  outline.lineTo(-.62,-1.32);outline.lineTo(-.86,-1.04);outline.closePath();
  const cardGeometry=new ExtrudeGeometry(outline,{depth:.085,bevelEnabled:true,bevelThickness:.036,bevelSize:.036,bevelSegments:2,curveSegments:1});
  const cardMetal=new MeshStandardMaterial({color:new Color(accent).lerp(new Color('#d5dce1'),.45),metalness:.63,roughness:.37});
  card.add(new Mesh(cardGeometry,[steel,cardMetal]));
  const plateCanvas=document.createElement('canvas');
  plateCanvas.width=800;plateCanvas.height=1200;
  const face=plateCanvas.getContext('2d');
  const foil=accent;
  let details:WalkoutCardDetails|undefined;
  if(face)paintWalkoutCard(face,crest,foil,details,artwork);
  const texture=new CanvasTexture(plateCanvas);
  texture.colorSpace=SRGBColorSpace;
  const plateGeometry=new PlaneGeometry(1.48,2.28);
  const plateMaterial=new MeshBasicMaterial({map:texture,toneMapped:false});
  const plate=new Mesh(plateGeometry,plateMaterial);
  plate.position.z=.127;
  card.add(plate);
  scene.add(card);

  const dustGeometry=new BufferGeometry();
  const dust=[];
  for(let i=0;i<150;i++){
    const angle=i*2.399963;
    dust.push(Math.sin(angle)*(2+i%18*.34),.3+i%22*.19,-9-i%29*.57);
  }
  dustGeometry.setAttribute('position',new Float32BufferAttribute(dust,3));
  const dustMaterial=new PointsMaterial({color:'#f1cf9f',size:.032,transparent:true,opacity:0,depthWrite:false});
  const motes=new Points(dustGeometry,dustMaterial);
  scene.add(motes);

  let width=0,height=0,landed=false;
  function useEconomy(){economy=true;width=0;}
  function render(elapsed:number){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w===0||h===0)return;
    if(w!==width||h!==height){
      width=w;height=h;
      camera.aspect=w/h;
      camera.fov=camera.aspect<.75?61:50;
      camera.updateProjectionMatrix();
      const pixelBudget=landed?(economy?1_500_000:2_500_000):(economy?560_000:1_250_000);
      const ratio=landed?Math.min(Math.max(devicePixelRatio||1,1.25),2):Math.min(devicePixelRatio||1,economy?1:1.5);
      renderer.setPixelRatio(Math.min(ratio,Math.sqrt(pixelBudget/(w*h))));
      renderer.setSize(w,h,false);
    }
    const t=Math.min(elapsed/duration,1);
    const open=ease(.44,.67,t);
    const arrival=ease(.60,.94,t);
    const approach=ease(.06,.46,t);
    const finish=ease(.73,.98,t);
    const orbit=ease(.61,.98,t);
    const x=(walkout?1.22:.40)*Math.sin(orbit*Math.PI);
    const endZ=camera.aspect<.75?-12.85:-13.5;
    const threshold=ease(.39,.48,t)-ease(.58,.72,t);
    camera.position.set(x,1.58-threshold*.16+finish*.17,MathUtils.lerp(MathUtils.lerp(10.6,-5.45,approach),endZ,arrival));
    camera.lookAt(0,1.8-threshold*.13+finish*.27,camera.position.z-9);

    pack.visible=t<.24;
    pack.position.set(0,1.68,8.1-ease(0,.24,t)*.97);
    pack.rotation.set(-.11,.38-ease(0,.21,t)*.58,.03);
    pack.scale.setScalar(1-ease(.15,.24,t)*.99);
    for(const {door,side} of doors)door.position.x=side*(1.5+open*3.42);
    runway.count=2*Math.min(runners.length/2,Math.max(0,Math.ceil((t-.08)/.027)));
    const portalCue=ease(.39,.58,t);
    portal.visible=portalCue>.06;
    entryLight.color.setRGB(.18+.82*portalCue,.10+.49*portalCue,.06+.21*portalCue);
    gateLight.intensity=14-threshold*5+open*25+10*Math.sin(portalCue*Math.PI);
    const finale=ease(.70,.97,t);
    const sweep=ease(.68,.92,t);
    stageLight.position.x=-2.8+2.8*sweep;
    stageLight.intensity=open*(walkout?72:34)+finale*(walkout?60:37)+18*Math.sin(sweep*Math.PI);
    revealLights.visible=finale>.13;
    lightCrown.visible=walkout&&finale>.74;
    revealGold.color.setRGB(.46+finale*.54,.38+finale*(walkout?.32:.51),.35+finale*(walkout?.14:.65));
    stadium.visible=walkout&&open>.15;
    card.visible=t>.72;
    card.position.set(0,MathUtils.lerp(.62,2.02,ease(.72,.96,t)),-17.27);
    const turn=ease(.74,.98,t);
    card.rotation.set(.14*(1-finish),MathUtils.lerp(1.77,0,turn),.11*(1-finish));
    motes.position.y=open*.5;
    motes.visible=!economy&&open>0;
    dustMaterial.opacity=walkout?open*.64:open*.20;
    renderer.render(scene,camera);
  }

  return {render,useEconomy,setCardDetails(nextDetails:WalkoutCardDetails){
    if(!face)return false;
    details=nextDetails;
    paintWalkoutCard(face,crest,foil,details,artwork);texture.needsUpdate=true;
    return true;
  },setCardArtwork(image:CanvasImageSource){
    if(!face||landed)return false;
    artwork=image;
    paintWalkoutCard(face,crest,foil,details,artwork);texture.needsUpdate=true;
    return true;
  },landCard(){
    if(!face)return null;
    if(!landed){landed=true;width=0;}
    render(duration);
    if(!width||!height)return null;
    // Project the empty number area of the settled card into CSS pixels.
    const project=(x:number,y:number)=>card.localToWorld(new Vector3(x,y,.129)).project(camera);
    const center=project(0,.209),left=project(-.615,.209),right=project(.615,.209);
    const top=project(0,.519),bottom=project(0,-.101);
    return {x:(center.x+1)*width/2,y:(1-center.y)*height/2,
      width:Math.abs(right.x-left.x)*width/2,height:Math.abs(top.y-bottom.y)*height/2};
  },dispose(){
    for(const mesh of instances)mesh.dispose();
    unitBox.dispose();cardGeometry.dispose();plateGeometry.dispose();dustGeometry.dispose();circleGeometry.dispose();
    for(const material of [...materials,white,blue,revealGold,entryLight,cardMetal,plateMaterial,dustMaterial,pitchMark])material.dispose();
    texture.dispose();renderer.dispose();renderer.forceContextLoss();
  }};
}
