import {test} from 'node:test';import assert from 'node:assert';
import {blocked} from '../src/core.js';
const d={veg:true,jain:false,egg:false,allergens:['peanut']};
test('allergen, diet and unknown data are blocked',()=>{
  assert.ok(blocked({diet:'veg',allergens:['peanut']},d));
  assert.ok(blocked({diet:'jain',allergens:[]},d));
  assert.ok(blocked({diet:'veg',allergens:['dairy']},{...d,allergens:null}));
  assert.equal(blocked({diet:'veg',allergens:[]},d),null);
});
