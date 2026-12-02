
"use client";

import React, { useMemo } from "react";
import { RoomItem, DoorWindowItem } from "@/types/editor";
import { Modal } from "@/components/ui/Modal";
import {
  Sun,
  Wind,
  Maximize,
  PanelsTopLeft,
  AlertTriangle,
  CheckCircle2,
  Info,
} from "lucide-react";
import { analyzeRoomEnvironment } from "@/lib/sunlightVentilationEngine";

interface SunlightVentilationModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectName: string;
  floorName: string;
  rooms: RoomItem[];
  doorsWindows: DoorWindowItem[];
}

export function SunlightVentilationModal({
  isOpen,
  onClose,
  projectName,
  floorName,
  rooms,
  doorsWindows,
}: SunlightVentilationModalProps) {
  const analysis = useMemo(
    () => analyzeRoomEnvironment(rooms, doorsWindows),
    [rooms, doorsWindows]
  );

  const getStatusStyle = (status: string) => {
    switch (status) {
        case "Potential Cross-Ventilation":
  return "bg-emerald-50 text-emerald-700";
case "Insufficient Data":
  return "bg-amber-50 text-amber-700";
      case "Good":
        return "bg-emerald-50 text-emerald-700";
      case "Moderate":
        return "bg-amber-50 text-amber-700";
      case "Low":
      case "Limited":
        return "bg-orange-50 text-orange-700";
      default:
        return "bg-red-50 text-red-700";
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Sunlight & Ventilation Analyzer"
      className="max-w-5xl max-h-[90vh] overflow-y-auto"
    >
      <div className="flex flex-col gap-6">
        <div>
          <h3 className="text-lg font-bold text-stone-900">
            {projectName} / {floorName}
          </h3>
          <p className="text-sm text-stone-500">
            Room-by-room environmental assessment
          </p>
        </div>

        {rooms.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-300 p-10 text-center">
            <PanelsTopLeft className="mx-auto h-10 w-10 text-stone-400" />
            <p className="mt-3 font-semibold text-stone-700">
              No rooms available
            </p>
            <p className="mt-1 text-sm text-stone-500">
              Add rooms to your floor plan to analyze them.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                <Maximize className="h-5 w-5 text-emerald-600" />
                <p className="mt-2 text-xs font-semibold text-stone-500">
                  Total Floor Area
                </p>
                <p className="text-xl font-black text-stone-900">
                  {analysis.totalFloorAreaSqm} m²
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                <Sun className="h-5 w-5 text-amber-500" />
                <p className="mt-2 text-xs font-semibold text-stone-500">
                  Total Window Area
                </p>
                <p className="text-xl font-black text-stone-900">
                  {analysis.totalWindowAreaSqm} m²
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                <PanelsTopLeft className="h-5 w-5 text-blue-600" />
                <p className="mt-2 text-xs font-semibold text-stone-500">
                  Total Windows
                </p>
                <p className="text-xl font-black text-stone-900">
                  {analysis.totalWindowCount}
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                <p className="mt-2 text-xs font-semibold text-stone-500">
                  Rooms Without Windows
                </p>
                <p className="text-xl font-black text-stone-900">
                  {analysis.roomsWithoutWindows}
                </p>
              </div>
            </div>

            <div>
              <h3 className="mb-3 font-bold text-stone-800">
                Room-by-Room Analysis
              </h3>

              <div className="flex flex-col gap-3">
                {analysis.rooms.map((room) => (
                  <div
                    key={room.id}
                    className="rounded-xl border border-stone-200 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-bold text-stone-900">
                        {room.name}
                      </h4>
                      <span className="text-xs text-stone-500">
                        {room.floorAreaSqm} m² floor area
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="rounded-lg bg-amber-50/70 p-3">
                        <div className="flex items-center gap-2">
                          <Sun className="h-4 w-4 text-amber-600" />
                          <span className="text-sm font-semibold text-stone-700">
                            Daylight Indicator
                          </span>
                        </div>
                        <p className="mt-2 text-lg font-bold text-stone-900">
                          {room.windowToFloorRatio}%
                        </p>
                        <span
                          className={`inline-block mt-1 rounded-full px-2.5 py-1 text-xs font-bold ${getStatusStyle(room.daylightAssessment)}`}
                        >
                          {room.daylightAssessment}
                        </span>
                        <p className="mt-2 text-xs text-stone-600">
                          Window area: {room.windowAreaSqm} m²
                        </p>
                      </div>

                      <div className="rounded-lg bg-sky-50/70 p-3">
                        <div className="flex items-center gap-2">
                          <Wind className="h-4 w-4 text-sky-600" />
                          <span className="text-sm font-semibold text-stone-700">
                            Ventilation Indicator
                          </span>
                        </div>
                        <p className="mt-2 text-lg font-bold text-stone-900">
                          {room.ventilationOpeningCount} openings
                        </p>
                        <span
                          className={`inline-block mt-1 rounded-full px-2.5 py-1 text-xs font-bold ${getStatusStyle(room.ventilationAssessment)}`}
                        >
                          {room.ventilationAssessment}
                        </span>
                        <p className="mt-2 text-xs text-stone-600">
                          {room.windowCount} windows detected
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-start gap-2 rounded-lg bg-stone-50 p-3">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
                      <p className="text-xs text-stone-600">
                        {room.recommendation}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center gap-2 font-bold text-amber-900">
                <AlertTriangle className="h-4 w-4" />
                Important: Estimated Analysis
              </div>
              <p className="mt-2 text-xs leading-relaxed text-amber-800">
                These indicators are preliminary geometric estimates based on
                the floor plan. They do not measure actual sunlight,
                illumination (lux), airflow or air changes per hour.
                Window orientation, external obstructions, window height
                and real-world site conditions are not included.
                Unassigned openings are not included in room-specific results.
              </p>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
