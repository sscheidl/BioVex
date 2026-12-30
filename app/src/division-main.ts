import { start } from './app';
import { modules, renderScene, type DivisionModule } from './division';
import { karyoModules, renderKaryo } from './karyo';

const all = { mitosis: modules.mitosis, meiosis: modules.meiosis, error: modules.error, ...karyoModules, compare: modules.compare };
start({
  modules: all, first: 'mitosis', intro: false,
  renderScene: (module, index, labels) => module === 'karyogram' || module === 'karyoPractice'
    ? renderKaryo(module, index, labels) : renderScene(module as DivisionModule, index, labels),
});
