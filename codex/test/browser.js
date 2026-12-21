const {
    spawn
  } = require('node:child_process'),
  fs = require('fs'),
  assert = require('assert');
const work = process.cwd() + '/.work';
fs.mkdirSync(work, {
  recursive: true
});
let b = spawn('/usr/bin/chromium', ['--headless', '--disable-background-networking', '--disable-gpu', '--disable-dev-shm-usage', '--remote-debugging-pipe', '--user-data-dir=' + work + '/chrome', '--no-first-run', 'about:blank'], {
  stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'],
  env: {
    ...process.env,
    HOME: work,
    TMPDIR: work
  }
});
let pending = {},
  errors = [],
  id = 0,
  sid,
  str = '';
b.stderr.pipe(fs.createWriteStream('.work/chrome.log'));
b.stdio[4].on('error', e => {
  console.error('Chromium · ' + e.message + ' · sprawdź .work/chrome.log');
  process.exitCode = 1;
});
b.stdio[4].setEncoding('utf8').on('data', data => {
  str += data;
  let parts = str.split('\x00');
  str = parts.pop();
  for (let p of parts) {
    let x = JSON.parse(p);
    if (x.id) pending[x.id](x);else if (x.method === 'Runtime.exceptionThrown' || x.method === 'Runtime.consoleAPICalled' && x.params.type === 'error') errors.push(x.params);
  }
});
async function send(method, params = {}) {
  let x = await new Promise(r => {
    pending[++id] = r;
    b.stdio[3].write(JSON.stringify({
      id,
      method,
      params,
      sessionId: sid
    }) + '\0');
  });
  if (x.error) throw Error(JSON.stringify(x.error));
  return x.result;
}
async function ev(expression) {
  let x = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true
  });
  if (x.exceptionDetails) throw Error(x.exceptionDetails.exception.description);
  return x.result.value;
}
async function snap(name) {
  fs.writeFileSync(work + '/' + name + '.png', Buffer.from((await send('Page.captureScreenshot')).data, 'base64'));
}
(async () => {
  let {
    targetId
  } = await send('Target.createTarget', {
    url: 'about:blank'
  });
  sid = (await send('Target.attachToTarget', {
    targetId,
    flatten: true
  })).sessionId;
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1097,
    height: 686,
    deviceScaleFactor: 1,
    mobile: false
  });
  await send('Network.enable');
  await send('Network.emulateNetworkConditions', {
    offline: true,
    latency: 0,
    downloadThroughput: 0,
    uploadThroughput: 0
  });
  await send('Page.navigate', {
    url: 'file://' + process.cwd() + '/index.html'
  });
  for (let i = 0; i < 80; i++) {
    if (await ev('typeof act==="function"')) break;
    await new Promise(r => setTimeout(r, 80));
  }
  await snap('home');
  console.log('errors', errors);
  let passed = 0;
  let count = await ev('courses.length');
  for (let i = 0; i < count; i++) {
    let result = await ev(`(i=>{
   learnIdx=i;act("learn");act("restart");
   let unexpected=[],run=0;
   while(lesson?.steps[lesson.at]&&run++<300){
     let at=lesson.at, id=lesson.steps[at].id;
     let btn=document.querySelector(".lit");
     if(!btn)unexpected.push([at,id,view]);
     act("show");
     if(lesson.at===at)return [false,at,id,view,msg,unexpected];
   }
   let score=i>=5&&i<=7?grade(model,i-5):"";
   act("exitLesson");return [true,run,unexpected,score]
  })(${i})`);
    console.log(i, JSON.stringify(result));
    if (result[0] && !result[2].length && (!result[3] || result[3].startsWith("Zaliczone"))) passed++;
    if (!result[0]) {
      await snap('error' + i);
      await ev('act("exitLesson")');
    }
  }
  assert.equal(errors.length, 0);
  assert.equal(passed, count);
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
}).finally(() => b.kill());
