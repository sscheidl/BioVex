import { start } from './app';
import { modules, renderScene, type DivisionModule } from './division';

start({ modules, first: 'mitosis', renderScene: (module, index, labels) => renderScene(module as DivisionModule, index, labels), intro: false });
