
import { RoomItem, DoorWindowItem } from "@/types/editor";

const PIXELS_PER_METER = 50;
const STANDARD_WINDOW_HEIGHT_METERS = 1.2;

/**
 * Determine if an opening belongs to a room either via explicit roomId
 * or spatial proximity to the room's wall perimeter (tolerance 24px).
 */
function inferOpeningForRoom(
  room: RoomItem,
  opening: DoorWindowItem
): { matches: boolean; wall: "NORTH" | "SOUTH" | "EAST" | "WEST" | undefined } {
  const tol = Math.max(room.wallThickness || 12, 24);
  const cx = opening.x;
  const cy = opening.y;

  // Explicit match keeps caller-assigned roomId; still infer wall edge if omitted
  const nearHorizontalBounds = cx >= room.x - tol && cx <= room.x + room.width + tol;
  const nearVerticalBounds = cy >= room.y - tol && cy <= room.y + room.height + tol;

  if (!nearHorizontalBounds || !nearVerticalBounds) {
    return { matches: opening.roomId === room.id, wall: opening.wall };
  }

  const distNorth = Math.abs(cy - room.y);
  const distSouth = Math.abs(cy - (room.y + room.height));
  const distWest = Math.abs(cx - room.x);
  const distEast = Math.abs(cx - (room.x + room.width));
  const minDist = Math.min(distNorth, distSouth, distWest, distEast);

  let inferredWall: "NORTH" | "SOUTH" | "EAST" | "WEST" = "SOUTH";
  if (minDist === distNorth) inferredWall = "NORTH";
  else if (minDist === distSouth) inferredWall = "SOUTH";
  else if (minDist === distWest) inferredWall = "WEST";
  else inferredWall = "EAST";

  const matches =
    opening.roomId === room.id || (!opening.roomId && minDist <= tol);

  return {
    matches,
    wall: opening.wall || inferredWall,
  };
}

export interface RoomEnvironmentReport {
  id: string;
  name: string;
  floorAreaSqm: number;
  windowAreaSqm: number;
  windowToFloorRatio: number;
  windowCount: number;
  ventilationOpeningCount: number;
  daylightAssessment: "Good" | "Moderate" | "Low" | "No Windows";
  ventilationAssessment:
  | "Potential Cross-Ventilation"
  | "Limited"
  | "Insufficient Data"
  | "No Openings";
  recommendation: string;
}

export interface EnvironmentAnalysis {
  rooms: RoomEnvironmentReport[];
  totalFloorAreaSqm: number;
  totalWindowAreaSqm: number;
  totalWindowCount: number;
  roomsWithoutWindows: number;
}

export function analyzeRoomEnvironment(
  rooms: RoomItem[],
  doorsWindows: DoorWindowItem[]
): EnvironmentAnalysis {
  const roomReports: RoomEnvironmentReport[] = rooms.map((room) => {
    const floorAreaSqm =
      (room.width / PIXELS_PER_METER) *
      (room.height / PIXELS_PER_METER);

    const matchedOpenings = doorsWindows
      .map((opening) => ({
        opening,
        match: inferOpeningForRoom(room, opening),
      }))
      .filter((entry) => entry.match.matches);

    const roomOpenings = matchedOpenings.map((entry) => entry.opening);

    const windows = roomOpenings.filter(
      (opening) => opening.type === "WINDOW"
    );

    const windowAreaSqm = windows.reduce((total, window) => {
      const widthM = (window.width || 60) / PIXELS_PER_METER;
      // In 2D plan view, window.height stores wall thickness (<= 30px / 0.6m);
      // use architectural sill-to-lintel height (1.2m) unless an elevation height (> 30px) is passed.
      const verticalHeightM =
        window.height > 30
          ? window.height / PIXELS_PER_METER
          : STANDARD_WINDOW_HEIGHT_METERS;

      return total + widthM * verticalHeightM;
    }, 0);

    const windowToFloorRatio =
      floorAreaSqm > 0
        ? (windowAreaSqm / floorAreaSqm) * 100
        : 0;

    const ventilationOpeningCount = roomOpenings.length;

    let daylightAssessment: RoomEnvironmentReport["daylightAssessment"];

    if (windows.length === 0) {
      daylightAssessment = "No Windows";
    } else if (windowToFloorRatio >= 20) {
      daylightAssessment = "Good";
    } else if (windowToFloorRatio >= 10) {
      daylightAssessment = "Moderate";
    } else {
      daylightAssessment = "Low";
    }

    let ventilationAssessment: RoomEnvironmentReport["ventilationAssessment"];

    const knownWalls = matchedOpenings
      .map((entry) => entry.match.wall)
      .filter((wall): wall is NonNullable<typeof wall> => Boolean(wall));

    const uniqueWalls = new Set(knownWalls);

    if (ventilationOpeningCount === 0) {
      ventilationAssessment = "No Openings";
    } else if (ventilationOpeningCount < 2) {
      ventilationAssessment = "Limited";
    } else if (knownWalls.length !== ventilationOpeningCount) {
      ventilationAssessment = "Insufficient Data";
    } else if (uniqueWalls.size >= 2) {
      ventilationAssessment = "Potential Cross-Ventilation";
    } else {
      ventilationAssessment = "Limited";
    }

    const recommendation =
      windows.length === 0
        ? "Consider adding windows for natural daylight."
        : windowToFloorRatio < 10
          ? "Consider increasing the window area."
          : ventilationOpeningCount < 2
            ? "Consider adding another opening for cross-ventilation."
            : "Review window placement and unobstructed airflow.";

    return {
      id: room.id,
      name: room.name || "Unnamed Room",
      floorAreaSqm: Math.round(floorAreaSqm * 100) / 100,
      windowAreaSqm: Math.round(windowAreaSqm * 100) / 100,
      windowToFloorRatio: Math.round(windowToFloorRatio * 100) / 100,
      windowCount: windows.length,
      ventilationOpeningCount,
      daylightAssessment,
      ventilationAssessment,
      recommendation,
    };
  });

  return {
    rooms: roomReports,
    totalFloorAreaSqm: Math.round(
      roomReports.reduce((sum, room) => sum + room.floorAreaSqm, 0) * 100
    ) / 100,
    totalWindowAreaSqm: Math.round(
      roomReports.reduce((sum, room) => sum + room.windowAreaSqm, 0) * 100
    ) / 100,
    totalWindowCount: roomReports.reduce(
      (sum, room) => sum + room.windowCount,
      0
    ),
    roomsWithoutWindows: roomReports.filter(
      (room) => room.windowCount === 0
    ).length,
  };
}
