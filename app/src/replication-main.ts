import { start } from './app';
import { modules, renderScene, type ReplicationModule } from './replication';

start({ modules, first: 'overview', renderScene: (module, index, labels) => renderScene(module as ReplicationModule, index, labels), intro: false });
