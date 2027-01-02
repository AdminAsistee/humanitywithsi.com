const PUBLIC_READINGS = [{"slug":"synthetic","title":"When AI says “everyone agreed,” whose voice is missing?","lines":[[0,"We hear a lot about AI. But who gets the final say?"],[7,"I’m Devin Reyes. I call artificial intelligence Synthetic Intelligence, or SI."],[14,"Synthetic means we built it. It learns patterns from examples."],[20,"Imagine you miss a meeting. The AI summary says, “Everyone agreed.”"],[26,"Then a teammate calls you. “I spoke up twice. I said we weren’t ready.”"],[35,"Now imagine that summary becomes the official record. Whose voice just disappeared?"],[43,"Before you act on an AI summary, ask the people who were there,"],[50,"“What did it miss? What are we still deciding?”"],[56,"Think deeper. Stay human."]]},{"slug":"hour","title":"Who gets the hour?","lines":[[0,"Picture a father at his kitchen table. AI helped him finish his report an hour early."],[8,"His daughter comes in. “Dad, can I tell you about my day?”"],[15,"“Give me a minute,” he says, and opens another email."],[21,"One email becomes five. When he looks up, she has gone."],[27,"AI saved him an hour, but he decides who gets it. He closes the laptop."],[34,"He sits beside her on the stairs. She starts from the beginning."],[40,"Tonight, think of someone you asked to wait. Go to them, or call."],[48,"Say, “I’m listening now. Tell me everything.” Then let them finish."],[55,"Think deeper. Stay human."]]},{"slug":"needed","title":"Am I still needed?","lines":[[0,"Picture a woman coming home from work. Today, AI did in one minute what took her years to learn."],[8,"She sits in her parked car, outside her own front door. “Am I still needed?”"],[15,"Nobody can tell her what her job will be next year."],[21,"Then the door opens. Her son is on the step in his socks."],[27,"She could say, “I’m fine.” She tells him, “I had a hard day.”"],[34,"He doesn’t ask what she got done. He takes her hand. “We saved you a plate.”"],[40,"Your work can change. Your worth remains. Tonight, tell one person what’s worrying you."],[48,"Say, “You don’t have to fix it. Can you sit with me?”"],[55,"Think deeper. Stay human."]]},{"slug":"learning","title":"What should children learn?","lines":[[0,"Picture a boy doing his homework with AI. Beside him, his grandfather is sewing on a button."],[8,"“Three times four is twelve,” the boy reads. “How do you know?” asks his grandfather."],[15,"The boy goes quiet. The answer is right, but he can’t explain it."],[21,"His grandfather could tell him. He reaches for the button jar instead."],[27,"He counts out twelve. “Show me.” The boy makes three rows of four."],[34,"Then two rows of six. “Still twelve!” Now the answer is his."],[40,"Today, when a child gives you an answer, ask, “Can you show me how?”"],[48,"Then wait. Keep your own hands still, and let them show you."],[55,"Think deeper. Stay human."]]},{"slug":"trying","title":"Why try, if AI is better?","lines":[[0,"Imagine a student with an empty page. Her essay is due tomorrow."],[8,"AI could write it in seconds, and it might sound better than hers."],[15,"“So why should I even try?” she asks her older brother."],[21,"He goes to the shelf and hands her his first notebook."],[27,"Every page is full of crossed-out lines. “This is where I learned to think,” he says."],[34,"She picks up her pen. The first sentence is clumsy. But it’s hers."],[40,"Today, before you ask AI, give yourself ten minutes. Write it, sketch it or say it aloud."],[48,"Then show someone. Ask, “What do you think I’m trying to say?”"],[55,"Think deeper. Stay human."]]},{"slug":"midnight","title":"The news at midnight","lines":[[0,"It’s past midnight. Picture a man in bed, reading about AI on his phone."],[8,"One headline says it will save us. The next says it will ruin us."],[15,"He reads one more, then one more. He isn’t wiser. He’s only more tired."],[21,"He can’t settle the future tonight. But he can choose where the phone sleeps."],[27,"He gets up and leaves it in a kitchen drawer. The house is quiet."],[34,"In the morning, his wife pours the tea. He looks up. “How did you sleep?”"],[40,"Tonight, leave your phone in another room. Write down one thing to do tomorrow."],[48,"Then say good night to someone. If you live alone, call a friend in the morning."],[55,"Think deeper. Stay human."]]},{"slug":"voice","title":"Let the dragon wait","lines":[[0,"It’s bedtime. Picture a mother reading her son a story about a dragon. AI wrote it."],[8,"He puts his hand on the page. “Were you ever afraid of the dark?”"],[15,"She’s tired, and there are only two pages left."],[21,"She could keep reading. But only she can answer that question."],[27,"So she puts the story down. The dragon can wait. “Yes,” she says."],[34,"“I slept with the hall light on.” He moves closer. “So do I.”"],[40,"Tonight, tell someone you love one true story from your own life."],[48,"It can be short. It only has to be yours."],[55,"Think deeper. Stay human."]]},{"slug":"lamp","title":"Which way should I go?","lines":[[0,"Picture a woman with a big decision. Should she stay, or start again in a new city?"],[8,"She asks AI. In seconds, it gives her a neat list, for and against."],[15,"It’s a good list. But the list won’t have to live with the answer. She will."],[21,"So she walks to an old friend’s house. They talk until it’s dark."],[27,"Her friend walks her home with a lamp. It lights only the next few steps."],[34,"“I can’t see the whole road,” she says. “But I know my next step.”"],[40,"Today, take one hard decision to someone who knows you well."],[48,"Say, “Don’t tell me what to do. Ask me what matters.”"],[55,"Think deeper. Stay human."]]}];
// The build supplies only the eight already published readings.
(() => {
  const el = id => document.getElementById(id);
  if (window.self !== window.top || window.isSecureContext === false ||
      (location.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(location.hostname))) {
    document.querySelector('.intro p').textContent = 'Open Voice Studio directly at https://humanitywithsi.com/portal/ to rehearse.';
    return;
  }
  const readings = PUBLIC_READINGS;
  const two = n => String(n).padStart(2, '0');
  let current, line = -1, position = 0, timer = null;
  function render(seconds) {
    position = Math.max(0, Math.min(60, seconds));
    el('position').value = position;
    el('clock').textContent = (position === 60 ? '1:00' : '0:' + two(Math.floor(position))) + ' / 1:00';
    const lines = current.lines;
    const i = lines.findLastIndex(([at]) => at <= position);
    if (i !== line) {
      line = i;
      el('counter').textContent = 'Line ' + (i + 1) + ' of ' + lines.length;
      el('line').textContent = lines[i][1];
      el('next').textContent = lines[i + 1] ? 'Next · ' + lines[i + 1][1] : 'Let the last words settle.';
    }
  }
  function pause() {
    clearInterval(timer);
    timer = null;
    el('play').textContent = position === 60 ? 'Read again' : position ? 'Resume' : 'Start rehearsal';
  }
  function choose(item) {
    current = item;
    line = -1;
    render(0);
    pause();
    el('edition').textContent = 'Reading ' + two(readings.indexOf(item) + 1) + ' / ' + two(readings.length);
    el('title').textContent = item.title;
    el('art').src = '../obj-' + item.slug + '.webp';
    el('story').href = '../' + item.slug + '.html';
    Array.from(el('list').children).forEach((button, i) =>
      button.setAttribute('aria-pressed', String(item === readings[i])));
  }
  readings.forEach((item, i) => {
    const button = document.createElement('button');
    const number = document.createElement('span');
    number.textContent = two(i + 1);
    button.append(number, item.title);
    button.onclick = () => {
      choose(item);
      el('play').focus({preventScroll:true});
      el('title').scrollIntoView({block:'start'});
    };
    el('list').append(button);
  });
  el('position').oninput = e => { render(+e.target.value); pause(); };
  el('reset').onclick = () => choose(current);
  el('play').onclick = () => {
    if (timer !== null) return pause();
    if (position === 60) render(0);
    const start = performance.now() - position * 1000;
    el('play').textContent = 'Pause';
    timer = setInterval(() => {
      render((performance.now() - start) / 1000);
      if (position === 60) pause();
    }, 100);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('pagehide', pause);
  choose(readings.find(item => location.hash === '#' + item.slug) || readings.find(item => item.slug === 'hour'));
  el('studio').hidden = false;
})();
