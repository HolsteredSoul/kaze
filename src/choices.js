// Each route is a single native button. The menu dispatcher handles keys and pads.
(() => {
  'use strict';

  // Two painted horizons. The crane and the wind gate double as cues for play.
  const art = {
    beacon: `
      <circle cx="313" cy="67" r="51" fill="#ffdf88"/>
      <path fill="#ffd880" d="M0 34l128 4-79 2 31 2H0zm480 20-143 4 89 1-46 3h100z"/>
      <path fill="#aa493e" d="M0 84l66-26 39 16 46-9 59 31 18-5 71 14 61-36 21 8 42-28 57 29v55H0z"/>
      <path fill="#5d2c38" d="M0 66l88 28 44-7 67 21 122 7 66-26 23 4 70-35v77H0z"/>
      <path fill="#271f30" d="M0 87l55 17 45-3 70 12 38 16H0zm480 2-34 5-7 8-41 3-35 13-42 11h159z"/>
      <g transform="translate(150 63)">
        <circle r="54" fill="#ffeb9850"/><circle r="41" fill="#ffea8977"/>
        <path fill="#381e28" d="M-5 72V29h-12l-7-49-7-3q20-4 31-18 11 14 31 18l-7 3-7 49H5v43z"/>
        <path fill="#ffbd42" d="M-19-19h38l-6 42h-26z"/>
        <path fill="#fffaad" d="M-13-19h26L9 23H-9z"/>
        <path fill="#fffce2" d="M0-16L4-2 9 2 4 6 0 20-4 6-9 2-4-2z"/>
      </g>
      <g transform="translate(287 66)">
        <path fill="#9f2d1f" d="M-60-2l33-8 14 4L8-37 10-8 69-24 25 8-4 24-30-4z"/>
        <path fill="#fff9d6" d="M-56-3l27-6 15 6L7-34 3 5 65-22 25 6-5 14-28-5z"/>
        <path fill="#ec7746" d="M-5 14l8-9 62-27-44 23z"/>
        <path fill="#ce4527" d="M-14-3L7-34-4 11z"/>
      </g>`,
    gale: `
      <circle cx="156" cy="48" r="33" fill="#aafbf1"/>
      <path fill="#7bdad7" d="M0 28l148 3-122 5 57 1H0zm480 33-186 2 83 2-33 3h136z"/>
      <path fill="#277588" d="M0 69l62-23 32 13 33-23 32 30 42 12 51 28 105-47 20 11 51-30 52 19v76H0z"/>
      <path fill="#15425a" d="M0 39l67 18 15 22 25-4 58 28 71 14 105-27 31 3 51-29 57 8v64H0z"/>
      <path fill="#111e37" d="M0 75l39 11 9 12 71 11 43 19H0zm480 2-46 9-55 31-43-1-40 14h184z"/>
      <g transform="translate(271 64)" fill="none">
        <circle r="47" stroke="#72fdec77" stroke-width="16"/>
        <circle r="47" stroke="#d5ffff" stroke-width="5" stroke-dasharray="62 12" transform="rotate(6)"/>
        <circle r="37" stroke="#75ffea" stroke-width="2"/>
        <path fill="#ffdc6b" d="M0-61l6 14-6 14-6-14zM0 61l6-14-6-14-6 14z"/>
      </g>
      <path fill="#ecfff6" d="M18 90C176 3 232 123 439 14 269 125 162 18 18 90zM106 51c87-29 122 31 246-18-104 54-154-7-246 18zM72 86c82-42 164 59 344-35C244 158 167 46 72 86z"/>
      <path fill="#ffefae" d="M117 57l3 9 9 3-9 3-3 9-3-9-9-3 9-3zm232-16 4 11 11 4-11 4-4 11-4-11-11-4 11-4zm35-19 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>`
  };

  // The open hand and the indigo sleeve return in Home waters. Here Ren
  // draws the band tight, leaving the knot that Kaze will have to undo.
  function memory(canvas, a) {
    const c = canvas.getContext('2d');
    c.scale(2,2);
    c.lineJoin = 'round';
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    function draw(now) {
      if (!canvas.isConnected) return;
      const f = still ? 1 : KazeFilm.ease(now-start, 130, 1590);
      c.drawImage(a.rail,0,0,440,247);
      c.fillStyle='#46243766';c.fillRect(0,0,440,240);
      c.drawImage(a.offer,-12,34,370,247);
      c.save();c.translate(126,165);c.rotate(-.46);
      function cloth(d,fill) {
        const p=new Path2D(d);
        c.fillStyle=fill;c.fill(p);c.strokeStyle='#74152a';c.lineWidth=1.2;c.stroke(p);
      }
      const dye=c.createLinearGradient(0,-45,0,43);
      for(const [at,color] of [[0,'#7a1731'],[.22,'#df2214'],[.32,'#ff6741'],[.63,'#c41f1b'],[1,'#630e2a']])
        dye.addColorStop(at,color);
      cloth('M-21 -26Q1 -35 27 -25Q22 5 32 24Q12 35 -14 29Q-23 10 -21 -26Z',dye);
      cloth('M-15 2C-54 6 -76 28 -113 0L-100 24L-121 33Q-69 68 -7 18Z',dye);
      cloth('M-31 -19Q-8 -25 17 -18L26 25Q-4 37 -21 31Z',dye);
      c.strokeStyle='#ffd173';c.lineWidth=1.4;
      for (const d of ['M-26 -17L-17 29M16 -15L22 22','M-97 17Q-70 32 -24 10M-112 32Q-70 54 -24 24'])
        c.stroke(new Path2D(d));
      c.restore();
      const x=97+45*f,y=78-26*f;
      const tail=new Path2D();
      tail.moveTo(113,163);tail.quadraticCurveTo(85+42*f,112,x-11,y);
      tail.lineTo(x+11,y);tail.quadraticCurveTo(117+26*f,97,132,162);
      const twist=c.createLinearGradient(0,y,0,160);
      for(const [at,color] of [[0,'#781620'],[.4,'#ff4821'],[.64,'#de140e'],[1,'#730f23']])
        twist.addColorStop(at,color);
      c.fillStyle=twist;c.fill(tail);c.strokeStyle='#fcaf44';c.lineWidth=2;c.stroke(tail);
      c.save();c.translate(123,157);c.scale(1.12-.18*f,1.12-.18*f);
      cloth('M-15 -16Q-28 -2 -18 14Q6 26 18 10L14 -17Q-7 -22 -15 -16Z',dye);
      cloth('M-11 -16Q-6 -9 -13 14L7 18Q23 -1 8 -19Z','#c61b18');
      c.strokeStyle='#ffc263';c.stroke(new Path2D('M-8 -16Q-3 1 -10 13M6 -17Q15 3 5 15'));
      c.restore();
      c.drawImage(a.fist,x-74,y-185,325,217);
      if (f < 1) requestAnimationFrame(draw);
    }
    draw(start);
  }

  function create(container, onChoose) {
    container.setAttribute('role', 'group');
    container.setAttribute('aria-labelledby', 'choiceTitle');
    container.setAttribute('aria-describedby', 'choicePrompt');
    let buttons = [], index = 0;

    function show({title, prompt, options}, sash) {
      container.innerHTML = `
        <div class="eyebrow">Choose your path</div>
        <h2 id="choiceTitle"></h2><p id="choicePrompt"></p>
        <div class="choiceRoutes"></div>
        <button class="back" data-action="title"><svg aria-hidden="true"><use href="#i-back"/></svg>Back to title</button>`;
      container.querySelector('h2').textContent = title;
      container.querySelector('p').textContent = prompt;
      if (sash) {
        const header = document.createElement('div');
        header.className = 'memory';
        header.innerHTML = '<canvas width="880" height="480" aria-hidden="true"></canvas><div></div>';
        header.lastChild.append(...container.querySelectorAll('.eyebrow,h2,p'));
        container.prepend(header);
        memory(header.firstChild, sash);
      }
      container.querySelector('.choiceRoutes').replaceChildren(...options.map(({id, label, detail}) => {
        const button = document.createElement('button');
        button.dataset.choice = id;
        button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 480 128" preserveAspectRatio="xMidYMid slice">${art[id]}</svg>
          <b></b><span></span>`;
        button.querySelector('b').textContent = label;
        button.querySelector('span').textContent = detail;
        button.onclick = () => {
          if (container.hidden || !container.contains(button)) return;
          hide();
          onChoose(id);
        };
        return button;
      }));
      buttons = [...container.querySelectorAll('button')];
      buttons.forEach((el, i) => {
        el.onfocus = () => {
          index = i;
          for (const button of buttons) button.classList.toggle('marked', button === el);
        };
      });
      container.hidden = false;
      buttons[0].focus({preventScroll:true});
    }

    function hide() {
      if (container.hidden) return;
      container.hidden = true;
      container.replaceChildren();
      buttons = [];
    }
    function move(delta) {
      if (!container.hidden) buttons[(index + delta + buttons.length) % buttons.length].focus({preventScroll:true});
    }
    function confirm() {
      if (!container.hidden) buttons[index].click();
    }
    return {show, hide, move, confirm};
  }
  globalThis.KazeChoices = {create};
})();
