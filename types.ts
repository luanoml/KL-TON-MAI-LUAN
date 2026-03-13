
export type RoofType = 'singleSlope' | 'doubleSlope';
export type RoofSheetType = 'seamRoofing' | 'seamlock500' | 'other';

export interface FormState {
  buildingLength: number;
  buildingWidth: number;
  roofType: RoofType;
  roofSheetType: RoofSheetType;
  roofSlopeLength: number;
  mainSheetLongLength: number;
  mainSheetShortLength: number;
  hasSkylight: 'yes' | 'no';
  skylightLength: number;
  skylightSlopeLength: number;
  hasInsulation: 'yes' | 'no';
  hasClampBox: 'yes' | 'no';
  skylightEndWallPanelLength: number;
  purlinCount: number;
  purlinCountLong: number;
  purlinCountShort: number;
}

export interface RoofSheetInfo {
  itemLabel: string;
  description?: string;
  quantity: number;
  length: number;
  totalLength: number;
  area: number;
}

export interface Results {
  roofSheetResults: RoofSheetInfo[];
  insulation: {
    type: string;
    quantity: number;
  } | null;
  clampBoxes: {
    quantity: number;
    description: string;
    breakdown: {
      roof: number;
      gable: number;
      gutter: number;
    };
  } | null;
  gableTrim: {
    quantity: number;
    length: number;
    totalLength: number;
  };
  gableTrimSupport: {
    totalLength: number;
    description: string;
  };
  gutter: {
    totalLength: number;
  };
  innerGutterClip: {
    quantity: number;
    description: string;
  };
  outerGutterClip: {
    quantity: number;
    description: string;
  };
  ridgeCap: {
    totalLength: number;
    notes: string;
  } | null;
  skylightEndFlashing: {
    totalLength: number;
    notes: string;
  } | null;
  skylightGableTrim: {
    totalLength: number;
    notes: string;
  } | null;
  skylightGableWaterFlashing: {
    totalLength: number;
    notes: string;
  } | null;
  skylightEndWallPanel: {
    quantity: number;
    length: number;
    totalLength: number;
    area: number;
  } | null;
  skylightGableWallPanel: {
    quantity: number;
  } | null;
  eaveClosures: {
    quantity: number;
  } | null;
  roofFasteners: {
    quantity: number;
  } | null;
}