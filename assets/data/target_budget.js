/* Fig.9 数据：由 cei2-sim/data/_jobs/ns_results_final.json 生成（每个值 = 3 seeds 的平均成功率 %） */
window.TARGET_BUDGET = {
 "N": [
  20,
  25,
  50,
  100,
  200
 ],
 "tasks": {
  "cube_in_bowl": "Cube in Bowl",
  "can_on_plate": "Can on Plate",
  "stack_cubes": "Stack Cubes"
 },
 "pairs": {
  "pp": "FR3-Robotiq → UR7e-XHand",
  "uxfr": "UR7e-XHand → FR3-Robotiq",
  "xd": "xArm7-Dex3-1 → UR7e-XHand",
  "uxxd": "UR7e-XHand → xArm7-Dex3-1"
 },
 "source": "cei2-sim/data/_jobs/ns_results_final.json (mean over 3 seeds x 50 layouts, 20k steps)",
 "data": {
  "pp": {
   "cube_in_bowl": {
    "target": [
     6.67,
     6.67,
     18.0,
     38.0,
     58.0
    ],
    "cotrain": [
     46.0,
     42.0,
     46.0,
     50.67,
     58.0
    ],
    "zero": 27.33
   },
   "can_on_plate": {
    "target": [
     2.67,
     4.0,
     10.67,
     26.0,
     27.33
    ],
    "cotrain": [
     30.0,
     33.33,
     30.0,
     32.0,
     27.33
    ],
    "zero": 24.0
   },
   "stack_cubes": {
    "target": [
     0.67,
     2.0,
     2.67,
     9.33,
     24.67
    ],
    "cotrain": [
     21.33,
     20.67,
     16.67,
     19.33,
     24.67
    ],
    "zero": 10.0
   }
  },
  "uxfr": {
   "cube_in_bowl": {
    "target": [
     7.33,
     10.67,
     24.67,
     43.33,
     58.0
    ],
    "cotrain": [
     69.33,
     50.67,
     64.67,
     49.33,
     58.0
    ],
    "zero": 32.0
   },
   "can_on_plate": {
    "target": [
     6.0,
     8.0,
     15.33,
     24.0,
     32.0
    ],
    "cotrain": [
     66.67,
     56.67,
     56.67,
     38.0,
     32.0
    ],
    "zero": 4.67
   },
   "stack_cubes": {
    "target": [
     0.67,
     2.0,
     5.33,
     17.33,
     35.33
    ],
    "cotrain": [
     35.33,
     46.0,
     34.67,
     30.67,
     35.33
    ],
    "zero": 8.0
   }
  },
  "xd": {
   "cube_in_bowl": {
    "target": [
     11.33,
     9.33,
     14.67,
     29.33,
     52.0
    ],
    "cotrain": [
     37.33,
     39.33,
     41.33,
     43.33,
     52.0
    ],
    "zero": 18.0
   },
   "can_on_plate": {
    "target": [
     8.67,
     8.0,
     13.33,
     40.67,
     58.0
    ],
    "cotrain": [
     41.33,
     54.67,
     44.0,
     60.67,
     58.0
    ],
    "zero": 40.0
   },
   "stack_cubes": {
    "target": [
     2.67,
     1.33,
     3.33,
     8.67,
     19.33
    ],
    "cotrain": [
     20.67,
     16.0,
     19.33,
     23.33,
     19.33
    ],
    "zero": 5.33
   }
  },
  "uxxd": {
   "cube_in_bowl": {
    "target": [
     4.67,
     4.0,
     14.67,
     30.67,
     48.67
    ],
    "cotrain": [
     46.67,
     51.33,
     44.67,
     53.33,
     48.67
    ],
    "zero": 43.33
   },
   "can_on_plate": {
    "target": [
     5.33,
     6.0,
     8.67,
     24.67,
     26.0
    ],
    "cotrain": [
     21.33,
     26.67,
     22.67,
     33.33,
     26.0
    ],
    "zero": 14.0
   },
   "stack_cubes": {
    "target": [
     2.0,
     2.0,
     4.0,
     14.67,
     26.67
    ],
    "cotrain": [
     22.67,
     20.0,
     32.67,
     30.67,
     26.67
    ],
    "zero": 18.0
   }
  }
 }
};
