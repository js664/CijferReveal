import {authorizeCommand as shared} from '../../shared/state/commands';
import {magisterOrigin} from '../../magister/src/magister/provider';

export function authorizeCommand(message:unknown,sender:chrome.runtime.MessageSender,id:string,popupUrl:string){
 return shared(message,sender,id,popupUrl,url=>url.origin==='https://leerling.somtoday.nl'||!!magisterOrigin(url.href));
}
