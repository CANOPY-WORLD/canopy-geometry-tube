// Pin the reviewed data and compiler independently. Check bytes before importing any scene.
const revision = 'e82d8356e13c39708aaab87a6e8df58d6f7f8038';
const atlas = 'CANOPY-WORLD/canopy-geometry-tube-atlas';
const github = 'https://github.com/' + atlas + '/tree/' + revision + '/';
const roots = [
  'https://raw.githubusercontent.com/' + atlas + '/' + revision + '/',
  'https://cdn.jsdelivr.net/gh/' + atlas + '@' + revision + '/'
];
const engine = [
  'https://srst-by722.github.io/london-geometry-atlas/viewer/engine.js',
  'https://raw.githubusercontent.com/SRST-by722/london-geometry-atlas/02f66f964a0a897f13719cf4c1454fad32a659db/viewer/engine.js'
];
const $ = id => document.getElementById(id);
const manifest = new Map();
async function verified(urls, hash, size, signal) {
  for (const url of urls) {
    try {
      const timeout = AbortSignal.timeout(20000);
      const response = await fetch(url, {signal:signal ? AbortSignal.any([timeout,signal]) : timeout, credentials:'omit'});
      if (!response.ok) throw Error('HTTP ' + response.status);
      const bytes = await response.arrayBuffer();
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
      const hex = Array.from(digest, b => b.toString(16).padStart(2,'0')).join('');
      if (hex !== hash || (size && bytes.byteLength !== size)) throw Error('Atlas verification failed');
      return new TextDecoder().decode(bytes);
    } catch (error) {
      if (signal?.aborted || url === urls.at(-1)) throw error;
    }
  }
}
async function moduleFrom(text) {
  const url = URL.createObjectURL(new Blob([text],{type:'text/javascript'}));
  try { return await import(url); }
  finally { URL.revokeObjectURL(url); }
}
function read(path, signal) {
  const record = manifest.get(path);
  if (!record) throw Error('Unknown atlas file');
  return verified(roots.map(root => root + path),record.hash,record.size,signal);
}
const colours = {Piccadilly:'#2045cb',District:'#00815a',Circle:'#eaba13'};
const order = ['TNG','HSD','BSC','ECT','GTR','SKS','KNB','HPC'];
const shortName = s => s.name.split(' (')[0];
let stations, view, current;
function showError(error, retry) {
  console.error(error);
  $('loading').hidden = false;
  $('loading').textContent = 'Could not open the model. Check your connection and WebGL 2 support.';
  const button = document.createElement('button');
  button.textContent = 'Retry';
  button.onclick = retry;
  $('loading').append(button);
}
function createView({THREE:T, OrbitControls, commands, compileModel, disposeModel}) {
  const canvas = $('model');
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1,1,1,-1,0.1,2500);
  camera.up.set(0,0,1);
  const controls = new OrbitControls(camera,canvas);
  const sun = new T.DirectionalLight(0xfff6e8,2.1);
  sun.position.set(-80,-100,160);
  scene.add(sun,new T.HemisphereLight(0xffffff,0xc6d3df,1.95));
  const clip = new T.Plane(new T.Vector3(0,0,-1),0);
  renderer.clippingPlanes = [clip];
  const layers = [];
  let bounds, axis, frame;
  function draw() {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      renderer.render(scene,camera);
    });
  }
  controls.addEventListener('change',draw);
  function fit() {
    if (!bounds) return;
    const centre = bounds.getCenter(new T.Vector3());
    // Align the view with the tracks, keeping the full station in a portrait viewport.
    const portrait = canvas.clientWidth < canvas.clientHeight * .9;
    const angle = axis + (portrait ? .38 : -.98);
    controls.target.copy(centre);
    camera.position.set(Math.cos(angle),Math.sin(angle),portrait ? .94 : .61)
      .normalize().multiplyScalar(600).add(centre);
    camera.lookAt(centre);
    camera.updateMatrixWorld();
    const projected = new T.Box3();
    for (const {mesh,box} of layers) if (mesh.visible) {
      projected.union(box.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,mesh.matrix)));
    }
    const size = projected.getSize(new T.Vector3());
    // A station may have an asymmetric approach tunnel. Centre its projection as well.
    const middle = projected.getCenter(new T.Vector3());
    const shift = new T.Vector3(middle.x,middle.y,0).applyQuaternion(camera.quaternion);
    camera.position.add(shift);
    controls.target.add(shift);
    camera.zoom = .85 * Math.min(canvas.clientWidth/size.x,canvas.clientHeight/size.y);
    controls.minZoom = camera.zoom/4;
    controls.maxZoom = Math.max(250,camera.zoom*8);
    controls.update();
    camera.updateProjectionMatrix();
    draw();
  }
  new ResizeObserver(() => {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w,h,false);
    Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});
    camera.updateProjectionMatrix();
    fit();
  }).observe(canvas);
  function slice() {
    if (!bounds) return;
    const value = Number($('cut').value);
    clip.constant = value===100 ? 1000 : bounds.min.z + (bounds.max.z-bounds.min.z)*value/100;
    $('height').value = value===100 ? 'Full height' : clip.constant.toFixed(1)+' m OD';
    draw();
  }
  function select() {
    if (!layers.length) return;
    bounds = new T.Box3();
    for (const {mesh,box,id} of layers) {
      mesh.visible = !$('part').value || id===$('part').value;
      if (mesh.visible) bounds.union(box.clone().applyMatrix4(mesh.matrix));
    }
    $('cut').value = 100;
    slice();
    fit();
  }
  $('part').onchange = select;
  $('cut').oninput = slice;
  $('reset').onclick = select;
  for (const [id,step] of [['in',1.35],['out',1/1.35]]) $(id).onclick = () => {
    if (!bounds) return;
    camera.zoom = Math.max(controls.minZoom,Math.min(controls.maxZoom,camera.zoom*step));
    camera.updateProjectionMatrix();
    draw();
  };
  return {
    clear() {
      bounds = null;
      for (const {mesh} of layers) disposeModel(mesh);
      layers.length = 0;
      $('part').replaceChildren(new Option('Whole station',''));
      $('cut').value=100;
      $('height').value='Full height';
      draw();
    },
    build(station, sources) {
      const origin = station.platforms[0];
      axis = origin.heading_rad % Math.PI;
      for (const [i,entry] of station.scenes.entries()) {
        const p = station.platforms.find(p => p.id===entry.placed_by);
        const {mesh,bounds:box} = compileModel(sources[i].default(commands));
        // Only subtract the horizontal origin. Heights stay in metres above Ordnance Datum.
        mesh.position.set(p.origin_enu_m[0]-origin.origin_enu_m[0],p.origin_enu_m[1]-origin.origin_enu_m[1],p.origin_enu_m[2]);
        mesh.rotation.z = p.heading_rad;
        mesh.updateMatrix();
        scene.add(mesh);
        layers.push({mesh,box,id:entry.id});
        $('part').add(new Option(entry.title,entry.id));
      }
      select();
    }
  };
}
async function visit() {
  const item = stations.find(s => s.id===location.hash.slice(1)) || stations.find(s => s.id.endsWith('HSD'));
  current?.abort();
  const request = current = new AbortController();
  const {signal} = request;
  view.clear();
  $('name').textContent = shortName(item);
  document.title = shortName(item)+' · CANOPY Geometry';
  $('station').value = item.id;
  for (const link of $('stations').children) {
    if (link.hash==='#'+item.id) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  $('lines').replaceChildren(...item.lines.map(line => {
    const span = document.createElement('span');
    span.textContent = line;
    span.style.setProperty('--line',colours[line]);
    return span;
  }));
  $('notes').hidden = false;
  $('notes').href = github+item.path;
  $('part').disabled = $('cut').disabled = true;
  $('loading').hidden = false;
  $('loading').textContent = 'Opening '+shortName(item)+'…';
  try {
    const station = JSON.parse(await read(item.path+'station.json',signal));
    let count=0;
    const sources = await Promise.all(station.scenes.map(async entry => {
      const text = await read(item.path+entry.file,signal);
      if (signal.aborted) return;
      $('loading').textContent = 'Loading scenes · '+(++count)+' / '+station.scenes.length;
      return moduleFrom(text);
    }));
    if (signal.aborted) return;
    view.build(station,sources);
    $('part').disabled = $('cut').disabled = false;
    $('loading').hidden = true;
  } catch (error) {
    if (signal.aborted) return;
    request.abort();
    view.clear();
    showError(error,visit);
  }
}
async function start() {
  $('atlas').href = github;
  const [index,library] = await Promise.all([
    verified(roots.map(root => root+'files.csv'),'aad11bab69f374b5c554f0df78b5e73fa77b114df90f34ad61b5bf12bb9719f3'),
    verified(engine,'7357d8617c693b08a56b5ab67d03ae5f90b2d4254b907039c764c5d34ea818e0').then(moduleFrom)
  ]);
  for (const line of index.trim().split(/\r?\n/).slice(1)) {
    const [path,size,hash] = line.split(',');
    manifest.set(path,{size:Number(size),hash});
  }
  stations = JSON.parse(await read('catalog.json')).stations;
  stations.sort((a,b) => order.indexOf(a.id.slice(-3))-order.indexOf(b.id.slice(-3)));
  view = createView(library);
  $('station').replaceChildren();
  for (const s of stations) {
    const link = document.createElement('a');
    link.textContent = shortName(s);
    link.href = '#'+s.id;
    $('stations').append(link);
    $('station').add(new Option(shortName(s),s.id));
  }
  $('station').disabled = $('search').disabled = false;
  $('station').onchange = () => { location.hash = $('station').value; };
  const normalize = text => text.toLowerCase().replace(/[^a-z]/g,'');
  $('search').oninput = () => {
    for (const a of $('stations').children) a.hidden = !normalize(a.textContent).includes(normalize($('search').value));
    $('empty').hidden = !!$('stations').querySelector('a:not([hidden])');
  };
  $('search').onkeydown = e => {
    if (e.key==='Enter') $('stations').querySelector('a:not([hidden])')?.click();
  };
  window.addEventListener('hashchange',visit);
  await visit();
}
start().catch(error => showError(error,() => location.reload()));
