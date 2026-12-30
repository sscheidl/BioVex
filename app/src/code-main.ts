import { start } from './app';
import { modules, renderScene, type CodeModule } from './code';

start({ modules, first: 'sun', renderScene: (module, index, labels) => renderScene(module as CodeModule, index, labels), intro: false });
