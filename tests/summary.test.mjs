import {test} from 'node:test';
import assert from 'node:assert/strict';
import {watchStatus,csvCell} from '../lib/training-summary.ts';
test('management statuses distinguish registered, partial and fully watched records',()=>{assert.equal(watchStatus([0,0,0],3),'Not started');assert.equal(watchStatus([100,50,0],3),'In progress');assert.equal(watchStatus([100,100,100],3),'Watched');assert.equal(watchStatus([100],3),'In progress');assert.equal(watchStatus([],3),'Not started');});
test('CSV keeps names and quotes intact without spreadsheet formula execution',()=>{assert.equal(csvCell('James "King"'),'"James ""King"""');assert.equal(csvCell('=1+1'),'"\'=1+1"');assert.equal(csvCell(' \t+1'),'"\' \t+1"');assert.equal(csvCell(50),'"50"');});
