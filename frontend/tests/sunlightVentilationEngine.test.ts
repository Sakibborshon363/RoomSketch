import { describe, it, expect } from "vitest";
import { analyzeRoomEnvironment } from "../src/lib/sunlightVentilationEngine";
import { RoomItem, DoorWindowItem } from "../src/types/editor";

describe("Sunlight & Ventilation Analyzer Engine", () => {
  const sampleRoom: RoomItem = {
    id: "room-living",
    name: "Living Room",
    x: 100,
    y: 100,
    width: 250, // 5m
    height: 200, // 4m -> 20 m^2
    wallThickness: 12,
    wallColor: "#2C3E50",
    floorColor: "#E8D8C8",
    floorMaterial: "hardwood_oak",
  };

  it("computes realistic daylight ratio using architectural glazing height for 2D plan windows", () => {
    const openings: DoorWindowItem[] = [
      {
        id: "win-1",
        roomId: "room-living",
        type: "WINDOW",
        name: "Wide Picture Window",
        x: 200,
        y: 100,
        width: 150, // 3.0m * 1.2m = 3.6 m^2 -> 18% WFR
        height: 12, // 2D wall thickness
        rotation: 0,
        wall: "NORTH",
      },
      {
        id: "win-2",
        roomId: "room-living",
        type: "WINDOW",
        name: "East Window",
        x: 350,
        y: 200,
        width: 75, // 1.5m * 1.2m = 1.8 m^2 -> total 5.4 m^2 / 20 m^2 = 27%
        height: 12,
        rotation: 90,
        wall: "EAST",
      },
    ];

    const result = analyzeRoomEnvironment([sampleRoom], openings);
    expect(result.rooms).toHaveLength(1);
    expect(result.rooms[0].floorAreaSqm).toBe(20);
    expect(result.rooms[0].windowAreaSqm).toBe(5.4);
    expect(result.rooms[0].windowToFloorRatio).toBe(27);
    expect(result.rooms[0].daylightAssessment).toBe("Good");
    expect(result.rooms[0].ventilationAssessment).toBe("Potential Cross-Ventilation");
  });

  it("matches perimeter-snapped windows and doors spatially even when roomId is omitted", () => {
    const openings: DoorWindowItem[] = [
      {
        id: "door-entry",
        type: "DOOR",
        name: "Main Door",
        x: 100,
        y: 180,
        width: 65,
        height: 12,
        rotation: 90,
      },
      {
        id: "win-front",
        type: "WINDOW",
        name: "Front Window",
        x: 220,
        y: 300,
        width: 100, // 2.0m * 1.2m = 2.4 m^2 -> 12%
        height: 12,
        rotation: 0,
      },
    ];

    const result = analyzeRoomEnvironment([sampleRoom], openings);
    expect(result.totalWindowCount).toBe(1);
    expect(result.rooms[0].daylightAssessment).toBe("Moderate");
    expect(result.rooms[0].ventilationAssessment).toBe("Potential Cross-Ventilation");
    expect(result.roomsWithoutWindows).toBe(0);
  });

  it("flags windowless interior rooms accurately", () => {
    const result = analyzeRoomEnvironment([sampleRoom], []);
    expect(result.roomsWithoutWindows).toBe(1);
    expect(result.rooms[0].daylightAssessment).toBe("No Windows");
    expect(result.rooms[0].ventilationAssessment).toBe("No Openings");
  });
});
