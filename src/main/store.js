const Store = require('electron-store').default;

const store = new Store({
  name: 'config',
  projectName: 'todo-widget',
  defaults: {
    windowPosition: { x: 120, y: 120 },
    windowSize: { width: 400, height: 280 },
    alwaysOnTop: true,
    openAtLogin: false,
    lastResetDate: '',
    tasks: [
      { id: '00000000-0000-0000-0000-000000000001', text: 'Write project proposal', done: false },
      { id: '00000000-0000-0000-0000-000000000002', text: 'Review PRs',             done: false },
      { id: '00000000-0000-0000-0000-000000000003', text: 'Team standup',           done: false },
      { id: '00000000-0000-0000-0000-000000000004', text: 'Fix the critical bug',   done: false },
      { id: '00000000-0000-0000-0000-000000000005', text: 'Deploy to staging',      done: false },
    ],
  },
});

module.exports = store;
