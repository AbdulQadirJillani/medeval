// Takes the homepage map film's pictures from the real 3D map. Redo it after changing the map, its
// labels or its floors:
//   1. npm run build && npm run start
//   2. run this file with the Playwright MCP's browser_run_code_unsafe (filename: scripts/map-film.js)
//   3. python3 scripts/map-film.py .playwright-mcp/map-film.json
// eslint-disable-next-line @typescript-eslint/no-unused-expressions -- Playwright runs the file as a function
async (page) => {
  const ROUTE = 'OT-Complex', WIDTH = 1300, HEIGHT = 860, SCALE = 2;
  // Where the film goes close (MapsFilm's CENTER and WAY, with room for tall phone screens)
  const CLOSE = { x: 1310, y: 580, w: 920, h: 960 };
  const context = await page.context().browser().newContext({ viewport: { width: WIDTH, height: HEIGHT + 68 }, reducedMotion: 'reduce' });
  // three.js announces its scenes and renderers to its devtools; listening gets us the real ones
  await context.addInitScript(() => {
    const found = window.found = {};
    window.__THREE_DEVTOOLS__ = new EventTarget();
    window.__THREE_DEVTOOLS__.addEventListener('observe', ({ detail }) => {
      if (detail.isScene) found.scene = detail;
      else if (detail.shadowMap) {
        found.renderer = detail;
        const render = detail.render;
        detail.render = (scene, camera) => { found.camera = camera; render.call(detail, scene, camera); };
      }
    });
  });
  const map = await context.newPage();
  await map.goto('http://localhost:3000/Maps');
  await map.waitForSelector('canvas');
  await map.waitForTimeout(2500);

  const view = await map.evaluate(() => found.camera.matrixWorld.toArray());
  await map.click('[role=combobox]');
  await map.getByRole('option', { name: ROUTE, exact: true }).click();
  await map.waitForTimeout(1500);

  const result = await map.evaluate(({ view, WIDTH, HEIGHT, SCALE, CLOSE }) => {
    const { scene, renderer, camera } = found;
    renderer.setAnimationLoop(null);
    renderer.setPixelRatio(1);
    // Back to the view the page opens with
    const world = camera.matrixWorld.clone().fromArray(view);
    world.decompose(camera.position, camera.quaternion, camera.scale);
    camera.aspect = WIDTH / HEIGHT;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    let tube, pin;
    scene.traverse(o => {
      if (o.isSprite) pin = o;
      if (o.geometry?.type === 'TubeGeometry') tube = o;
    });
    const route = tube.parent;
    const campus = scene.children.find(o => o.isGroup && o !== route && o.children.length > 20);
    const walker = scene.children.find(o => o.isGroup && o !== route && o !== campus);
    const materials = new Set();
    campus.traverse(o => [o.material].flat().forEach(m => m && materials.add(m)));

    // Part of the picture, in its own pixels, at any sharpness
    const shoot = ({ x, y, w, h }, sharpness) => {
      renderer.setSize(w * sharpness, h * sharpness);
      camera.setViewOffset(WIDTH * SCALE, HEIGHT * SCALE, x, y, w, h);
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png');
    };
    const ALL = { x: 0, y: 0, w: WIDTH * SCALE, h: HEIGHT * SCALE };
    walker.visible = false;
    const pictures = {};
    const shootTheme = theme => {
      route.visible = false;
      pictures[`map-${theme}`] = shoot(ALL, 0.75);
      pictures[`map-close-${theme}`] = shoot(CLOSE, 1.75);
      // The route alone, still hidden where buildings hide it
      route.visible = true;
      pin.visible = false;
      materials.forEach(m => { m.colorWrite = false; });
      pictures[`map-route-${theme}`] = shoot(CLOSE, 1.75);
      materials.forEach(m => { m.colorWrite = true; });
    };
    const project = p => {
      const v = p.clone().project(camera);
      return [(v.x + 1) * WIDTH * SCALE / 2, (1 - v.y) * HEIGHT * SCALE / 2].map(Math.round);
    };
    const line = tube.geometry.parameters.path.getSpacedPoints(120).map(project);
    pictures['map-pin'] = pin.material.map.image.toDataURL('image/png');
    const tower = project(camera.position.clone().set(1342.5, 0, 1369));
    // Repainting the theme is the page's own MutationObserver, so give it a turn each time
    const turn = () => new Promise(done => setTimeout(done, 50));
    return (async () => {
      for (const theme of ['light', 'dark']) {
        document.documentElement.classList.toggle('dark', theme === 'dark');
        await turn();
        shootTheme(theme);
      }
      camera.clearViewOffset();
      return { width: WIDTH * SCALE, height: HEIGHT * SCALE, close: CLOSE, tower, end: line.at(-1), line, pictures };
    })();
  }, { view, WIDTH, HEIGHT, SCALE, CLOSE });
  const saved = '.playwright-mcp/map-film.json';
  const [download] = await Promise.all([
    map.waitForEvent('download'),
    map.evaluate(json => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([json]));
      link.download = 'map-film.json';
      link.click();
    }, JSON.stringify(result)),
  ]);
  await download.saveAs(saved);
  await context.close();
  return saved;
}
