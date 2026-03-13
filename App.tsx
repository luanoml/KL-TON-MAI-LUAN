
import React, { useState, useEffect, useCallback } from 'react';
import { LABELS } from './constants';
import type { FormState, Results, RoofSheetInfo } from './types';
import NumberInput from './components/NumberInput';
import SelectInput from './components/SelectInput';
import ResultsDisplay from './components/ResultsDisplay';
import { BuildingIcon, CalculatorIcon } from './components/Icons';
import DonationBanner from './components/DonationBanner';

const App: React.FC = () => {
  const [form, setForm] = useState<FormState>({
    buildingLength: 50,
    buildingWidth: 20,
    roofType: 'doubleSlope',
    roofSheetType: 'seamRoofing',
    roofSlopeLength: 10.5,
    mainSheetLongLength: 10.5,
    mainSheetShortLength: 8.5,
    purlinCount: 8,
    purlinCountLong: 8,
    purlinCountShort: 6,
    hasSkylight: 'yes',
    skylightLength: 10,
    skylightSlopeLength: 2,
    hasInsulation: 'yes',
    hasClampBox: 'yes',
    skylightEndWallPanelLength: 1,
  });

  const [results, setResults] = useState<Results | null>(null);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) : value,
    }));
  };
  
  const calculateTakeoff = useCallback((inputs: FormState): Results => {
    const {
      buildingLength,
      roofType,
      roofSheetType,
      roofSlopeLength,
      mainSheetLongLength,
      mainSheetShortLength,
      purlinCount,
      purlinCountLong,
      purlinCountShort,
      hasSkylight,
      skylightLength,
      skylightSlopeLength,
      hasInsulation,
      hasClampBox,
      skylightEndWallPanelLength,
    } = inputs;

    const slopeMultiplier = roofType === 'doubleSlope' ? 2 : 1;
    const isSeamType = roofSheetType === 'seamRoofing' || roofSheetType === 'seamlock500';
    const hasComplexSkylight = hasSkylight === 'yes' && roofType === 'doubleSlope';

    let mainRoofSheetWidth = 1;
    if (roofSheetType === 'seamRoofing') mainRoofSheetWidth = 0.475;
    else if (roofSheetType === 'seamlock500') mainRoofSheetWidth = 0.5;
    
    const skylightRoofSheetWidth = 1; // Always industrial wave sheet (1000mm)

    // 1. Roof Sheets
    const roofSheetResults: RoofSheetInfo[] = [];
    let totalSheetQuantity = 0;
    let roofFasteners: Results['roofFasteners'] = null;

    if (hasComplexSkylight && skylightLength > 0 && skylightLength < buildingLength) {
        // Skylight Roof Sheets
        const skylightSheetQuantity = Math.ceil(skylightLength / skylightRoofSheetWidth) * 2; // 2 slopes for skylight
        const skylightTotalLength = skylightSheetQuantity * skylightSlopeLength;
        roofSheetResults.push({
            itemLabel: LABELS.skylightRoofSheet,
            description: LABELS.industrialWaveSheet,
            quantity: skylightSheetQuantity,
            length: skylightSlopeLength,
            totalLength: skylightTotalLength,
            area: skylightTotalLength * skylightRoofSheetWidth,
        });

        const mainSheetDescription = roofSheetType === 'seamRoofing' ? LABELS.seamRoofing : 
                                     roofSheetType === 'seamlock500' ? LABELS.seamlock500 : 
                                     LABELS.otherRoofing;

        // Main Roof - Part without skylight (Long sheets)
        const noSkylightPartLength = buildingLength - skylightLength;
        const mainSheetsLong = Math.ceil(noSkylightPartLength / mainRoofSheetWidth) * 2;
        const mainLongTotalLength = mainSheetsLong * mainSheetLongLength;
        roofSheetResults.push({
            itemLabel: LABELS.mainRoofSheetLong,
            description: mainSheetDescription,
            quantity: mainSheetsLong,
            length: mainSheetLongLength,
            totalLength: mainLongTotalLength,
            area: mainLongTotalLength * mainRoofSheetWidth,
        });

        // Main Roof - Part with skylight (Short sheets)
        const mainSheetsShort = Math.ceil(skylightLength / mainRoofSheetWidth) * 2;
        const mainShortTotalLength = mainSheetsShort * mainSheetShortLength;
        roofSheetResults.push({
            itemLabel: LABELS.mainRoofSheetShort,
            description: mainSheetDescription,
            quantity: mainSheetsShort,
            length: mainSheetShortLength,
            totalLength: mainShortTotalLength,
            area: mainShortTotalLength * mainRoofSheetWidth,
        });

        totalSheetQuantity = mainSheetsLong + mainSheetsShort;
        roofFasteners = { quantity: (mainSheetsLong * purlinCountLong) + (mainSheetsShort * purlinCountShort) };
    } else {
        // Simple case (no skylight, or single slope with skylight)
        let effectiveBuildingLength = buildingLength;
        if (hasSkylight === 'yes' && skylightLength > 0 && skylightLength < buildingLength) {
             effectiveBuildingLength = buildingLength - skylightLength;
             // Add skylight sheets for single slope case
             const skylightSheetQuantity = Math.ceil(skylightLength / skylightRoofSheetWidth) * slopeMultiplier;
             const skylightTotalLength = skylightSheetQuantity * skylightSlopeLength;
             roofSheetResults.push({
                itemLabel: LABELS.skylightRoofSheet,
                description: LABELS.industrialWaveSheet,
                quantity: skylightSheetQuantity,
                length: skylightSlopeLength,
                totalLength: skylightTotalLength,
                area: skylightTotalLength * skylightRoofSheetWidth,
            });
        }
        
        const sheetQuantityPerSlope = Math.ceil(effectiveBuildingLength / mainRoofSheetWidth);
        totalSheetQuantity = sheetQuantityPerSlope * slopeMultiplier;
        const mainTotalLength = totalSheetQuantity * roofSlopeLength;
        roofSheetResults.push({
            itemLabel: LABELS.metalRoofSheet,
            description: roofSheetType === 'seamRoofing' ? LABELS.seamRoofing : 
                         roofSheetType === 'seamlock500' ? LABELS.seamlock500 : 
                         LABELS.otherRoofing,
            quantity: totalSheetQuantity,
            length: roofSlopeLength,
            totalLength: mainTotalLength,
            area: mainTotalLength * mainRoofSheetWidth,
        });
        roofFasteners = { quantity: totalSheetQuantity * purlinCount };
    }

    // 2. Insulation
    let insulation: Results['insulation'] = null;
    if (hasInsulation === 'yes') {
      const insulationType = isSeamType ? LABELS.puFoam : LABELS.polystyreneFoam;
      const mainRoofArea = roofSheetResults
        .filter(sheet => sheet.itemLabel !== LABELS.skylightRoofSheet)
        .reduce((sum, sheet) => sum + sheet.area, 0);
      insulation = {
        type: insulationType,
        quantity: mainRoofArea,
      };
    }

    // 3. Gable Trim
    const trimQuantity = roofType === 'singleSlope' ? 2 : 4;
    const trimLength = hasComplexSkylight ? mainSheetLongLength : roofSlopeLength;
    const gableTrim = {
      quantity: trimQuantity,
      length: trimLength,
      totalLength: trimQuantity * trimLength,
    };

    // 4. Gutter and Accessories
    const gutterLength = buildingLength * slopeMultiplier;
    const gutter = { totalLength: gutterLength };
    const gutterClipQuantity = Math.ceil(gutterLength); // Assume 1 clip per meter
    const innerGutterClip = { quantity: gutterClipQuantity, description: LABELS.gutterClipNote };
    const outerGutterClip = { quantity: gutterClipQuantity, description: LABELS.gutterClipNote };

    // 6. Gable Trim Support
    const gableTrimSupport = {
      totalLength: gableTrim.totalLength,
      description: isSeamType ? LABELS.gableTrimSupportZNote : LABELS.gableTrimSupportVNote,
    };
    
    // 7. Flashings & Skylight Items
    let ridgeCap: Results['ridgeCap'] = null;
    if (roofType === 'doubleSlope') {
      ridgeCap = { totalLength: buildingLength, notes: LABELS.ridgeCapNote };
    }

    let skylightEndFlashing: Results['skylightEndFlashing'] = null;
    let skylightGableTrim: Results['skylightGableTrim'] = null;
    let skylightGableWaterFlashing: Results['skylightGableWaterFlashing'] = null;
    let skylightEndWallPanel: Results['skylightEndWallPanel'] = null;
    let skylightGableWallPanel: Results['skylightGableWallPanel'] = null;

    if (hasSkylight === 'yes') {
      skylightEndFlashing = { totalLength: skylightLength * 2, notes: LABELS.skylightEndFlashingNote };
      skylightGableTrim = { totalLength: 1.15 * skylightSlopeLength * 4, notes: LABELS.skylightGableTrimNote };
      skylightGableWaterFlashing = { totalLength: 0.7 * skylightSlopeLength * 4, notes: LABELS.skylightGableWaterFlashingNote };
    
      const skylightSheets = roofSheetResults.find(s => s.itemLabel === LABELS.skylightRoofSheet);
      const skylightSheetQuantity = skylightSheets ? skylightSheets.quantity : 0;
      
      if (skylightSheetQuantity > 0) {
          const totalLength = skylightSheetQuantity * skylightEndWallPanelLength;
          skylightEndWallPanel = {
              quantity: skylightSheetQuantity,
              length: skylightEndWallPanelLength,
              totalLength: totalLength,
              area: totalLength * 1, // Assuming 1m width for wall panels
          };
      }
    
      skylightGableWallPanel = {
          quantity: 0.5 * skylightSlopeLength * 0.7 * skylightSlopeLength * 4
      };
    }

    // 5. Clamp Box (only for seam roofing) - MOVED & UPDATED
    let clampBoxes: Results['clampBoxes'] = null;
    if (isSeamType && hasClampBox === 'yes') {
        const clampBoxesForRoof = totalSheetQuantity;
        
        let totalGableLength = gableTrim.totalLength;
        if (skylightGableTrim) {
            totalGableLength += skylightGableTrim.totalLength;
        }
        const clampBoxesForGableTrim = Math.ceil(totalGableLength);

        const clampBoxesForGutter = outerGutterClip.quantity * 2;
        
        clampBoxes = {
            quantity: clampBoxesForRoof + clampBoxesForGableTrim + clampBoxesForGutter,
            description: LABELS.clampBoxNote,
            breakdown: {
                roof: clampBoxesForRoof,
                gable: clampBoxesForGableTrim,
                gutter: clampBoxesForGutter,
            },
        };
    }

    // 8. Other accessories
    const eaveClosures = { quantity: totalSheetQuantity };


    return { 
        roofSheetResults, 
        insulation, 
        clampBoxes, 
        gableTrim, 
        gableTrimSupport,
        gutter,
        innerGutterClip,
        outerGutterClip,
        ridgeCap,
        skylightEndFlashing,
        skylightGableTrim,
        skylightGableWaterFlashing,
        skylightEndWallPanel,
        skylightGableWallPanel,
        eaveClosures,
        roofFasteners,
    };
  }, []);


  useEffect(() => {
    setResults(calculateTakeoff(form));
  }, [form, calculateTakeoff]);

  const yesNoOptions = { yes: LABELS.yes, no: LABELS.no };
  const showComplexSkylightOptions = form.hasSkylight === 'yes' && form.roofType === 'doubleSlope';

  return (
    <div className="min-h-screen font-sans text-slate-800 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-slate-900">{LABELS.title}</h1>
          <p className="text-lg text-slate-600 mt-2">{LABELS.subtitle}</p>
        </header>
        
        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Input Form Section */}
          <div className="bg-white p-6 rounded-xl shadow-lg space-y-6">
            <h2 className="text-2xl font-semibold flex items-center gap-3 text-slate-700">
              <BuildingIcon />
              {LABELS.buildingInfo}
            </h2>
            
            {/* General Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              <NumberInput name="buildingLength" label={LABELS.buildingLength} value={form.buildingLength} onChange={handleInputChange} unit="m" />
              <NumberInput name="buildingWidth" label={LABELS.buildingWidth} value={form.buildingWidth} onChange={handleInputChange} unit="m" />
              <SelectInput name="roofType" label={LABELS.roofType} value={form.roofType} onChange={handleInputChange} options={{ singleSlope: LABELS.singleSlope, doubleSlope: LABELS.doubleSlope }} />
              <SelectInput name="roofSheetType" label={LABELS.roofSheetType} value={form.roofSheetType} onChange={handleInputChange} options={{ seamRoofing: LABELS.seamRoofing, seamlock500: LABELS.seamlock500, other: LABELS.otherRoofing }} />
            </div>

            {/* Skylight Section */}
            <div className="border-t pt-4">
                <h3 className="font-semibold text-slate-600 mb-3">{LABELS.skylightSectionTitle}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                    <SelectInput name="hasSkylight" label={LABELS.skylightOption} value={form.hasSkylight} onChange={handleInputChange} options={yesNoOptions} />
                    {form.hasSkylight === 'yes' && (
                    <>
                        <NumberInput name="skylightLength" label={LABELS.skylightLength} value={form.skylightLength} onChange={handleInputChange} unit="m" />
                        <NumberInput name="skylightSlopeLength" label={LABELS.skylightSlopeLength} value={form.skylightSlopeLength} onChange={handleInputChange} unit="m" />
                        <NumberInput name="skylightEndWallPanelLength" label={LABELS.skylightEndWallPanelLength} value={form.skylightEndWallPanelLength} onChange={handleInputChange} unit="m" />
                    </>
                    )}
                </div>
            </div>

            {/* Main Roof Section */}
            <div className="border-t pt-4">
                <h3 className="font-semibold text-slate-600 mb-3">{LABELS.mainRoofSectionTitle}</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                    {!showComplexSkylightOptions && (
                        <>
                            <NumberInput name="roofSlopeLength" label={LABELS.roofSlopeLength} value={form.roofSlopeLength} onChange={handleInputChange} unit="m" />
                            <NumberInput name="purlinCount" label={LABELS.purlinCount} value={form.purlinCount} onChange={handleInputChange} />
                        </>
                    )}
                    {showComplexSkylightOptions && (
                        <>
                            <NumberInput name="mainSheetLongLength" label={LABELS.mainSheetLongLength} value={form.mainSheetLongLength} onChange={handleInputChange} unit="m" />
                             <NumberInput name="purlinCountLong" label={LABELS.purlinCountLong} value={form.purlinCountLong} onChange={handleInputChange} />
                            <NumberInput name="mainSheetShortLength" label={LABELS.mainSheetShortLength} value={form.mainSheetShortLength} onChange={handleInputChange} unit="m" />
                             <NumberInput name="purlinCountShort" label={LABELS.purlinCountShort} value={form.purlinCountShort} onChange={handleInputChange} />
                        </>
                    )}
                </div>
            </div>

            {/* Accessories Section */}
            <div className="border-t pt-4">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                    <SelectInput name="hasInsulation" label={LABELS.insulationOption} value={form.hasInsulation} onChange={handleInputChange} options={yesNoOptions} />
                    {(form.roofSheetType === 'seamRoofing' || form.roofSheetType === 'seamlock500') && (
                    <SelectInput name="hasClampBox" label={LABELS.clampBoxOption} value={form.hasClampBox} onChange={handleInputChange} options={yesNoOptions} />
                    )}
                </div>
            </div>

          </div>
          
          {/* Results Section */}
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <h2 className="text-2xl font-semibold mb-6 flex items-center gap-3 text-slate-700">
              <CalculatorIcon />
              {LABELS.quantityTakeoffResults}
            </h2>
            {results && <ResultsDisplay results={results} />}
          </div>
        </main>

        <footer className="text-center mt-12 text-slate-500 text-sm">
          <p>{LABELS.footerText}</p>
          <DonationBanner />
        </footer>
      </div>
    </div>
  );
};

export default App;