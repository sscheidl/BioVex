import { start } from './app';
import { renderScene } from './scenes';
import { modules, type Module } from './steps';

start({ modules, first: 'overview', renderScene: (module, index, labels) => renderScene(module as Module, index, labels), intro: true });
