
import { RoomItem, DoorWindowItem } from "@/types/editor";

const PIXELS_PER_METER = 50;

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

    const roomOpenings = doorsWindows.filter(
      (opening) => opening.roomId === room.id
    );

    const windows = roomOpenings.filter(
      (opening) => opening.type === "WINDOW"
    );

    const windowAreaSqm = windows.reduce((total, window) => {
      const widthM = window.width / PIXELS_PER_METER;
      const heightM = window.height / PIXELS_PER_METER;

      return total + widthM * heightM;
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

const knownWalls = roomOpenings
  .map((opening) => opening.wall)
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
