import {registerStorageWorker} from '../../shared/state/worker';
import {authorizeCommand} from '../../shared/state/commands';
registerStorageWorker(authorizeCommand);
