import { defineThreeScene, THREE } from '../api';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const tau = Math.PI * 2;
const sweets = ['#fc6f92', '#fff3d2', '#68d8a3', '#ffb53c', '#993055'];

export default defineThreeScene({
  id:'arare', name:'雛あられ', group:'hina',
  description:'菱餅の工場を回る三色のあられ。拍に合わせてレールを跳ね、低音で桃の花の風車が回る。',
  short:'菱餅の遊園地で弾む雛あられ。ポップな四つ打ち・ドロップ',
  fov:30,
  setup({scene,camera,uniforms}) {
    const materials = sweets.map(()=>new THREE.MeshPhongMaterial({shininess:45,specular:0x454033}));
    const colors = sweets.map(hex=>new THREE.Color(hex));
    const parts = sweets.map(()=>[] as THREE.BufferGeometry[]);
    // Merge by pigment so the columns, cushions, rails and sleepers stay cheap.
    function add(i: number, g: THREE.BufferGeometry, x=0,y=0,z=0) {
      parts[i]!.push(g.index ? g.toNonIndexed().translate(x,y,z) : g.translate(x,y,z));
    }
    function slab(i:number,x:number,y:number,z:number,size:number,height:number) {
      const g = new RoundedBoxGeometry(size,height,size,2,.086);
      g.rotateY(Math.PI/4).scale(1,1,.72);
      add(i,g,x,y,z);
    }
    function pole(i:number,x:number,y:number,z:number,r:number,h:number) {
      add(i,new THREE.CylinderGeometry(r,r,h,16),x,y,z);
    }
    function hishi(x:number,z:number,top:number,w:number) {
      pole(4,x,(top-1.5)/2-1.5,z,.32,top+1.5);
      slab(4,x,top-.98,z,w+.16,.17);
      for(let j=0;j<3;j++) slab(j,x,top-.16-.303*j,z,w,.33);
    }
    hishi(0,0,1.13,3.45);
    pole(4,0,1.94,0,.083,1.72);
    pole(3,0,1.18,0,.39,.12);
    for (let i=0; i<6; i++) {
      const a=i*tau/6;
      const x=4.06*Math.cos(a), z=3.22*Math.sin(a);
      hishi(x,z,.78+.63*Math.cos(2*a),1.56);
    }

    // Six crests correspond to the six launch pads. Rails and rice share the
    // same closed path, including a pair of banks on the long descents.
    const at = (a:number,r=0)=>new THREE.Vector3(
      (4.06+r)*Math.cos(a), 1.1+.63*Math.cos(2*a)-.33*(1-Math.cos(6*a))+.14*r*Math.sin(6*a),
      (3.22+r)*Math.sin(a),
    );
    for(const side of [-1,1]) {
      const curve = new THREE.CatmullRomCurve3(Array.from({length:144},(_,i)=>at(tau*i/144,side*.15)),true);
      add(side<0?4:3,new THREE.TubeGeometry(curve,288,.059,8,true));
    }
    for(let i=0;i<72;i++){
      const a=i*tau/72, p=at(a);
      const g=new THREE.BoxGeometry(.48,.074,.105).rotateY(-a);
      add(1,g,p.x,p.y-.065,p.z);
      if(i%12===0) pole(3,p.x,p.y-.19,p.z,.17,.32);
      if(i%12===6) pole(4,p.x,(p.y-3)/2,p.z,.083,3+p.y);
    }
    const floor = new THREE.PlaneGeometry(160,160).rotateX(-Math.PI/2);
    add(1,floor,0,-3,0);
    for(let i=-6;i<=6;i++){
      add(3,new THREE.BoxGeometry(42,.01,.028),0,-2.99,2*i);
      add(3,new THREE.BoxGeometry(.028,.01,42),2*i,-2.99,0);
    }
    parts.forEach((list,i)=>scene.add(new THREE.Mesh(mergeGeometries(list),materials[i])));

    // Petals on a central pinwheel, with a raised golden button.
    const flower=new THREE.Group();
    flower.position.set(0,2.66,0);
    const petals=Array.from({length:5},(_,i)=>{
      const a=tau*i/5;
      return new THREE.SphereGeometry(.495,20,14).scale(.89,1.22,.4)
        .translate(0,.69,0).rotateZ(a);
    });
    flower.add(new THREE.Mesh(mergeGeometries(petals),materials[0]));
    const button=new THREE.Mesh(new THREE.SphereGeometry(.36,20,12),materials[3]);
    button.position.z=.11;
    flower.add(button);
    scene.add(flower);

    // Speckled grain and a gently irregular silhouette distinguish the puffed rice.
    const puff=new THREE.IcosahedronGeometry(.265,3);
    const pos=puff.attributes.position!;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const r=1+.045*Math.cos(59*x+21*z)*Math.sin(46*y)+.035*Math.sin(22*x-11*z);
      pos.setXYZ(i,x*r,y*r,z*r);
    }
    puff.computeVertexNormals();
    const count=24;
    const balls=new THREE.InstancedMesh(puff,new THREE.MeshPhongMaterial({flatShading:true}),count);
    const shade=new THREE.InstancedMesh(new THREE.CircleGeometry(.26,24).rotateX(-Math.PI/2),
      new THREE.MeshBasicMaterial({color:0x76344f, transparent:true,opacity:.22,depthWrite:false}),count);
    balls.frustumCulled=shade.frustumCulled=false;
    scene.add(balls,shade);
    const lamp=new THREE.DirectionalLight(0xffead3,2.2);
    lamp.position.set(3,7,4);
    const rim=new THREE.DirectionalLight(0xffefec,1.28);
    rim.position.set(-6,3,-4);
    scene.add(lamp,rim,new THREE.HemisphereLight(0xfff6ee,0xfe9ca6,1.84));
    const obj=new THREE.Object3D(), m=new THREE.Matrix4();
    const bg=new THREE.Color();
    const fog=new THREE.Fog(bg,20,32);
    scene.fog=fog;
    scene.background=bg;
    let progress=0, spin=0, thump=0;
    return {
      update({dt,bpm,beatPulse,bass,intensity,high,t}){
        const d=Math.min(dt,.1);
        thump+=((beatPulse*.75+bass*.25)*intensity-thump)*(1-Math.exp(-14*d));
        progress+=d*(bpm>60?bpm/60:2)*(.7+intensity*.64);
        spin+=d*(.49+intensity*(.55+bass*2.47));
        const a=uniforms.uColA.value,b=uniforms.uColB.value,c=uniforms.uColC.value;
        for(let i=0;i<materials.length;i++) {
          const tint=i===2?b:i===1||i===3?c:a;
          materials[i]!.color.copy(colors[i]!).lerp(tint,i===4?.07:.18);
        }
        bg.copy(colors[0]!).lerp(c,.39);
        fog.color.copy(bg);
        rim.intensity=1.06+high*.62;
        for(let i=0;i<count;i++){
          const phase=(i+progress)*tau/count;
          const r=.5+.5*Math.cos(6*phase);
          const y=1.1+.63*Math.cos(2*phase)-.66*(1-r);
          const jump=Math.abs(Math.sin((progress+.25*i)*Math.PI))*(.15+r*r*(.54+thump*.63));
          const x=4.06*Math.cos(phase),z=3.22*Math.sin(phase);
          obj.position.set(x,y+.29+jump,z);
          obj.rotation.set(i+spin*2,0,phase*7);
          obj.scale.set(1,.93+.18*jump,1);
          obj.updateMatrix();
          balls.setMatrixAt(i,obj.matrix);
          balls.setColorAt(i,materials[i%3]!.color);
          const s=.9/(1+jump);
          shade.setMatrixAt(i,m.makeScale(s,1,s).setPosition(x,y+.022,z));
        }
        balls.instanceMatrix.needsUpdate=shade.instanceMatrix.needsUpdate=true;
        balls.instanceColor!.needsUpdate=true;
        const turn=.46+.27*Math.sin(.39*t);
        flower.rotation.set(-.44,turn,spin,'YXZ');
        flower.scale.setScalar(1+.13*thump);
        const distance=17.8/Math.min(1,camera.aspect/1.29);
        camera.position.setFromSphericalCoords(distance,.94+.049*Math.sin(.34*t),turn);
        camera.lookAt(0,.93,0);
      },
      reset(){progress=spin=thump=0;},
    };
  },
});
