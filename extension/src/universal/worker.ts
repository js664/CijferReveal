import '../../magister/src/magister/configure-diagnostics';
import '../../magister/src/magister/debug-worker';
import '../../magister/src/magister/auth-worker';
import {registerStorageWorker} from '../../shared/state/worker';
import {authorizeCommand} from './commands';

// Both providers share exactly one transaction queue. Two workers could lose
// concurrent writes to poState when grades arrive in different tabs.
registerStorageWorker(authorizeCommand);
