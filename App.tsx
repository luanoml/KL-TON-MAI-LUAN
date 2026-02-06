
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { LABELS } from './constants';
import type { FormState, Results, RoofSheetInfo } from './types';
import NumberInput from './components/NumberInput';
import SelectInput from './components/SelectInput';
import ResultsDisplay from './components/ResultsDisplay';
import { BuildingIcon, CalculatorIcon } from './components/Icons';

const App: React.FC = () => {
  const [showDonation, setShowDonation] = useState(false);
  const donationRef = useRef<HTMLDivElement>(null);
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
    const isSeamRoofing = roofSheetType === 'seamRoofing';
    const hasComplexSkylight = hasSkylight === 'yes' && roofType === 'doubleSlope';

    const mainRoofSheetWidth = isSeamRoofing ? 0.475 : 1;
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

        const mainSheetDescription = isSeamRoofing ? LABELS.seamRoofing : LABELS.otherRoofing;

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
            description: isSeamRoofing ? LABELS.seamRoofing : LABELS.otherRoofing,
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
      const insulationType = isSeamRoofing ? LABELS.puFoam : LABELS.polystyreneFoam;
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
      description: isSeamRoofing ? LABELS.gableTrimSupportZNote : LABELS.gableTrimSupportVNote,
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
    if (isSeamRoofing && hasClampBox === 'yes') {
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

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (donationRef.current && !donationRef.current.contains(event.target as Node)) {
        setShowDonation(false);
      }
    };
    if (showDonation) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showDonation]);

  const yesNoOptions = { yes: LABELS.yes, no: LABELS.no };
  const showComplexSkylightOptions = form.hasSkylight === 'yes' && form.roofType === 'doubleSlope';

  return (
    <div className="min-h-screen font-sans text-slate-800 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Donation Banner - Top Right */}
        <div className="flex justify-end mb-4">
          <div className="relative" ref={donationRef}>
            <button
              onClick={() => setShowDonation(!showDonation)}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-amber-50 to-amber-100 border border-amber-200 rounded-lg shadow-sm hover:shadow-md transition-all duration-300 group"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
              <span className="text-sm font-medium text-amber-800 italic">
                Mọi đóng góp của bạn là nền tảng để dự án tiếp tục phát triển.
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 text-amber-500 transition-transform duration-300 ${showDonation ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showDonation && (
              <div className="absolute right-0 top-full mt-3 z-50 animate-fadeIn">
                <div className="bg-white rounded-xl shadow-2xl border border-amber-100 p-6 w-80">
                  <div className="text-center space-y-3">
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-amber-50">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-800">Ủng hộ dự án</h3>
                    <p className="text-sm text-slate-500 leading-relaxed">
                      Quét mã QR bên dưới để đóng góp qua TPBank
                    </p>
                    <div className="pt-2 pb-1">
                      <img
                        src="/donation-qr.jpg"
                        alt="QR Code Đóng góp - TPBank - TRAN NGUYEN LUAN"
                        className="w-full rounded-lg border border-slate-100 shadow-sm"
                      />
                    </div>
                    <p className="text-xs text-slate-400 italic pt-1">
                      Xin chân thành cảm ơn sự ủng hộ của bạn!
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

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
              <SelectInput name="roofSheetType" label={LABELS.roofSheetType} value={form.roofSheetType} onChange={handleInputChange} options={{ seamRoofing: LABELS.seamRoofing, other: LABELS.otherRoofing }} />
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
                    {form.roofSheetType === 'seamRoofing' && (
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
        </footer>
      </div>
    </div>
  );
};

export default App;