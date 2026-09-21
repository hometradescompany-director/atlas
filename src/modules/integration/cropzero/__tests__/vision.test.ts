import { describe,expect,it } from "vitest";
import { normaliseVisionPayload } from "../vision";

describe("CropZero vision adapter",()=>{
  it("clamps provider geometry and drops malformed proposals",()=>{
    const result=normaliseVisionPayload({
      proposals:[
        {kind:"primary_subject",x:0.8,y:0.1,w:0.5,h:0.6,confidence:1.2,label:"subject"},
        {kind:"unknown",x:0,y:0,w:1,h:1},
      ],
      focalPoint:{x:2,y:-1},
    },"test/model");
    expect(result.proposals).toHaveLength(1);
    expect(result.proposals[0]?.rect.x).toBe(0.8);
    expect(result.proposals[0]?.rect.y).toBe(0.1);
    expect(result.proposals[0]?.rect.w).toBeCloseTo(0.2);
    expect(result.proposals[0]?.rect.h).toBe(0.6);
    expect(result.proposals[0]?.confidence).toBe(1);
    expect(result.focalPoint).toEqual({x:1,y:0});
    expect(result.usedNetwork).toBe(true);
  });
});
