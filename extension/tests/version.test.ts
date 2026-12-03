import {it,expect} from 'vitest';
import {compareStableVersions} from '../shared/version';

it('detects a newer stable release and ignores equal or older versions',()=>{
 expect(compareStableVersions('0.2.3','v0.2.4')).toBe(-1);
 expect(compareStableVersions('0.2.4','0.2.4')).toBe(0);
 expect(compareStableVersions('0.2.5','0.2.4')).toBe(1);
});


it('rejects malformed, prerelease, and unsafe version strings',()=>{
 for(const value of ['latest','v0.2.4-beta.1','0.2','0.2.4/anything',''])expect(compareStableVersions('0.2.3',value)).toBeNull();
});
