const Store = require('electron-store').default;
const { getSkin, skinToTodoAppearance } = require('../shared/skins');

const defaultSkin = getSkin('midnight');

const store = new Store({
  name: 'config',
  projectName: 'todo-widget',
  defaults: {
    windowPosition: { x: 120, y: 120 },
    windowSize: { width: 400, height: 300 },
    alwaysOnTop: true,
    openAtLogin: true,
    acrylic: true,
    lastResetDate: '',
    // 'carry' = keep unfinished, drop completed at midnight; 'clear' = start empty
    carryOverMode: 'carry',
    skinId: 'midnight',
    appearance: skinToTodoAppearance(defaultSkin),
    tasks: [
      { id: '00000000-0000-0000-0000-000000000001', text: 'Write project proposal', done: false, priority: 0 },
      { id: '00000000-0000-0000-0000-000000000002', text: 'Review PRs',             done: false, priority: 0 },
      { id: '00000000-0000-0000-0000-000000000003', text: 'Team standup',           done: false, priority: 0 },
      { id: '00000000-0000-0000-0000-000000000004', text: 'Fix the critical bug',   done: false, priority: 0 },
      { id: '00000000-0000-0000-0000-000000000005', text: 'Deploy to staging',      done: false, priority: 0 },
    ],
  },
});

module.exports = store;
