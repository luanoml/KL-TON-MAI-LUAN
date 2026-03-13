
import React, { useState } from 'react';
import type { Results } from '../types';
import { LABELS } from '../constants';
import { CopyIcon } from './Icons';

interface ResultsDisplayProps {
  results: Results;
}

const formatNumber = (num: number) => {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2, useGrouping: false }).format(num);
};

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ results }) => {
    const [copyStatus, setCopyStatus] = useState(LABELS.copyToExcel);

    const generateExcelString = () => {
        const headers = [LABELS.item, LABELS.description, LABELS.length, LABELS.unit, LABELS.quantity, LABELS.notes].join('\t');
        
        const rows = [];

        const mainRoofSheets = results.roofSheetResults.filter(s => s.itemLabel !== LABELS.skylightRoofSheet);
        const skylightRoofSheets = results.roofSheetResults.filter(s => s.itemLabel === LABELS.skylightRoofSheet);
        
        // --- Main Roof Sheets ---
        rows.push([LABELS.mainRoofingResultsTitle].join('\t'));
        mainRoofSheets.forEach(sheet => {
            rows.push([
                sheet.itemLabel, sheet.description || "", formatNumber(sheet.length * 1000), LABELS.sheets, formatNumber(sheet.quantity), `${LABELS.totalLength}: ${formatNumber(sheet.totalLength)} m (${formatNumber(sheet.area)} ${LABELS.m2})`
            ].join('\t'));
        });

        // --- Skylight Materials ---
        if (skylightRoofSheets.length > 0 || results.skylightEndWallPanel || results.skylightGableWallPanel) {
            rows.push([]); // Spacer
            rows.push([LABELS.skylightRoofingResultsTitle].join('\t'));
        }
        skylightRoofSheets.forEach(sheet => {
            rows.push([
                sheet.itemLabel, sheet.description || "", formatNumber(sheet.length * 1000), LABELS.sheets, formatNumber(sheet.quantity), `${LABELS.totalLength}: ${formatNumber(sheet.totalLength)} m (${formatNumber(sheet.area)} ${LABELS.m2})`
            ].join('\t'));
        });

        if (results.skylightEndWallPanel) {
             rows.push([
                LABELS.skylightEndWallPanel, "", formatNumber(results.skylightEndWallPanel.length * 1000), LABELS.sheets, formatNumber(results.skylightEndWallPanel.quantity), `${LABELS.totalLength}: ${formatNumber(results.skylightEndWallPanel.totalLength)} m (${formatNumber(results.skylightEndWallPanel.area)} ${LABELS.m2})`
            ].join('\t'));
        }
        if (results.skylightGableWallPanel) {
            rows.push([
                LABELS.skylightGableWallPanel, "", "-", LABELS.m2, LABELS.provisional, `${formatNumber(results.skylightGableWallPanel.quantity)} ${LABELS.m2}`
            ].join('\t'));
        }
        
        // --- Trims and Gutters ---
        rows.push([]); // Spacer
        rows.push([LABELS.trimsAndGuttersSectionTitle].join('\t'));
        rows.push([ LABELS.gutter, "", formatNumber(results.gutter.totalLength), LABELS.m, "-", "" ].join('\t'));
        rows.push([ LABELS.gableTrim, "", formatNumber(results.gableTrim.length), LABELS.m, formatNumber(results.gableTrim.quantity), `${LABELS.totalLength}: ${formatNumber(results.gableTrim.totalLength)} m.` ].join('\t'));
        if (results.ridgeCap) {
             rows.push([ LABELS.ridgeCap, "", formatNumber(results.ridgeCap.totalLength), LABELS.m, "-", results.ridgeCap.notes ].join('\t'));
        }
        if (results.skylightEndFlashing) {
            rows.push([ LABELS.skylightEndFlashing, "", formatNumber(results.skylightEndFlashing.totalLength), LABELS.m, "-", results.skylightEndFlashing.notes ].join('\t'));
        }
        if (results.skylightGableTrim) {
            rows.push([ LABELS.skylightGableTrim, "", formatNumber(results.skylightGableTrim.totalLength), LABELS.m, "-", results.skylightGableTrim.notes ].join('\t'));
        }
        if (results.skylightGableWaterFlashing) {
            rows.push([ LABELS.skylightGableWaterFlashing, "", formatNumber(results.skylightGableWaterFlashing.totalLength), LABELS.m, "-", results.skylightGableWaterFlashing.notes ].join('\t'));
        }


        // --- Other Accessories ---
        rows.push([]); // Spacer
        rows.push([LABELS.otherAccessoriesSectionTitle].join('\t'));
        if(results.insulation) {
            rows.push([
                LABELS.insulation, results.insulation.type, "", LABELS.m2, formatNumber(results.insulation.quantity), ""
            ].join('\t'));
        }
        rows.push([ LABELS.innerGutterClip, results.innerGutterClip.description, "-", LABELS.pieces, formatNumber(results.innerGutterClip.quantity), "" ].join('\t'));
        rows.push([ LABELS.outerGutterClip, results.outerGutterClip.description, "-", LABELS.pieces, formatNumber(results.outerGutterClip.quantity), "" ].join('\t'));
        if(results.clampBoxes) {
            const note = LABELS.clampBoxBreakdownNote
                .replace('{roof}', formatNumber(results.clampBoxes.breakdown.roof))
                .replace('{gable}', formatNumber(results.clampBoxes.breakdown.gable))
                .replace('{gutter}', formatNumber(results.clampBoxes.breakdown.gutter));
            rows.push([ LABELS.clampBox, results.clampBoxes.description, "-", LABELS.boxes, formatNumber(results.clampBoxes.quantity), note ].join('\t'));
        }
        rows.push([ LABELS.gableTrimSupport, results.gableTrimSupport.description, formatNumber(results.gableTrimSupport.totalLength), LABELS.m, "-", "" ].join('\t'));
        if (results.eaveClosures) {
            rows.push([ LABELS.eaveClosures, "", "-", LABELS.sets, formatNumber(results.eaveClosures.quantity), "" ].join('\t'));
        }
        if (results.roofFasteners) {
            rows.push([ LABELS.roofFasteners, "", "-", LABELS.pieces, formatNumber(results.roofFasteners.quantity), "" ].join('\t'));
        }

        return [headers, ...rows].join('\n');
    }

    const handleCopy = () => {
        const excelString = generateExcelString();
        navigator.clipboard.writeText(excelString).then(() => {
            setCopyStatus(LABELS.copied);
            setTimeout(() => setCopyStatus(LABELS.copyToExcel), 2000);
        });
    }

    const mainRoofSheets = results.roofSheetResults.filter(s => s.itemLabel !== LABELS.skylightRoofSheet);
    const skylightRoofSheets = results.roofSheetResults.filter(s => s.itemLabel === LABELS.skylightRoofSheet);

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-slate-500">
          <thead className="text-xs text-slate-700 uppercase bg-slate-100">
            <tr>
              <th scope="col" className="px-4 py-3">{LABELS.item}</th>
              <th scope="col" className="px-4 py-3">{LABELS.description}</th>
              <th scope="col" className="px-4 py-3 text-right">{LABELS.length}</th>
              <th scope="col" className="px-4 py-3">{LABELS.unit}</th>
              <th scope="col" className="px-4 py-3 text-right">{LABELS.quantity}</th>
              <th scope="col" className="px-4 py-3">{LABELS.notes}</th>
            </tr>
          </thead>
          <tbody>
            {/* Main Roof Section */}
            <tr className="bg-slate-50">
                <td colSpan={6} className="px-4 py-2 font-bold text-slate-600">{LABELS.mainRoofingResultsTitle}</td>
            </tr>
            {mainRoofSheets.map((sheet, index) => (
                <tr className="bg-white border-b" key={`main-${index}`}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{sheet.itemLabel}</td>
                    <td className="px-4 py-3">{sheet.description || ''}</td>
                    <td className="px-4 py-3 text-right">{formatNumber(sheet.length * 1000)}</td>
                    <td className="px-4 py-3">{LABELS.sheets}</td>
                    <td className="px-4 py-3 text-right">{formatNumber(sheet.quantity)}</td>
                    <td className="px-4 py-3 text-xs">{`${LABELS.totalLength}: ${formatNumber(sheet.totalLength)} m (${formatNumber(sheet.area)} ${LABELS.m2})`}</td>
                </tr>
            ))}

            {/* Skylight Section */}
            {(skylightRoofSheets.length > 0 || results.skylightEndWallPanel || results.skylightGableWallPanel) && (
                 <tr className="bg-slate-50">
                    <td colSpan={6} className="px-4 py-2 font-bold text-slate-600">{LABELS.skylightRoofingResultsTitle}</td>
                </tr>
            )}
            {skylightRoofSheets.map((sheet, index) => (
                 <tr className="bg-white border-b" key={`skylight-${index}`}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{sheet.itemLabel}</td>
                    <td className="px-4 py-3">{sheet.description || ''}</td>
                    <td className="px-4 py-3 text-right">{formatNumber(sheet.length * 1000)}</td>
                    <td className="px-4 py-3">{LABELS.sheets}</td>
                    <td className="px-4 py-3 text-right">{formatNumber(sheet.quantity)}</td>
                    <td className="px-4 py-3 text-xs">{`${LABELS.totalLength}: ${formatNumber(sheet.totalLength)} m (${formatNumber(sheet.area)} ${LABELS.m2})`}</td>
                </tr>
            ))}
            {results.skylightEndWallPanel && (
                 <tr className="bg-white border-b">
                    <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.skylightEndWallPanel}</td>
                    <td className="px-4 py-3"></td>
                    <td className="px-4 py-3 text-right">{formatNumber(results.skylightEndWallPanel.length * 1000)}</td>
                    <td className="px-4 py-3">{LABELS.sheets}</td>
                    <td className="px-4 py-3 text-right">{formatNumber(results.skylightEndWallPanel.quantity)}</td>
                    <td className="px-4 py-3 text-xs">{`${LABELS.totalLength}: ${formatNumber(results.skylightEndWallPanel.totalLength)} m (${formatNumber(results.skylightEndWallPanel.area)} ${LABELS.m2})`}</td>
                </tr>
            )}
            {results.skylightGableWallPanel && (
                <tr className="bg-white border-b">
                    <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.skylightGableWallPanel}</td>
                    <td className="px-4 py-3"></td>
                    <td className="px-4 py-3 text-right">-</td>
                    <td className="px-4 py-3">{LABELS.m2}</td>
                    <td className="px-4 py-3 text-right">{LABELS.provisional}</td>
                    <td className="px-4 py-3 text-xs">{`${formatNumber(results.skylightGableWallPanel.quantity)} ${LABELS.m2}`}</td>
                </tr>
            )}
            
            {/* Trims and Gutters Section */}
            <tr className="bg-slate-50">
                <td colSpan={6} className="px-4 py-2 font-bold text-slate-600">{LABELS.trimsAndGuttersSectionTitle}</td>
            </tr>
            <tr className="bg-white border-b">
              <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.gutter}</td>
              <td className="px-4 py-3"></td>
              <td className="px-4 py-3 text-right">{formatNumber(results.gutter.totalLength)}</td>
              <td className="px-4 py-3">{LABELS.m}</td>
              <td className="px-4 py-3 text-right">-</td>
              <td className="px-4 py-3 text-xs"></td>
            </tr>
            <tr className="bg-white border-b">
              <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.gableTrim}</td>
              <td className="px-4 py-3"></td>
              <td className="px-4 py-3 text-right">{formatNumber(results.gableTrim.length)}</td>
              <td className="px-4 py-3">{LABELS.m}</td>
              <td className="px-4 py-3 text-right">{formatNumber(results.gableTrim.quantity)}</td>
              <td className="px-4 py-3 text-xs">{`${LABELS.totalLength}: ${formatNumber(results.gableTrim.totalLength)} m`}</td>
            </tr>
            {results.ridgeCap && (
                <tr className="bg-white border-b">
                    <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.ridgeCap}</td>
                    <td className="px-4 py-3"></td>
                    <td className="px-4 py-3 text-right">{formatNumber(results.ridgeCap.totalLength)}</td>
                    <td className="px-4 py-3">{LABELS.m}</td>
                    <td className="px-4 py-3 text-right">-</td>
                    <td className="px-4 py-3 text-xs">{results.ridgeCap.notes}</td>
                </tr>
            )}
            {results.skylightEndFlashing && (
                <tr className="bg-white border-b">
                    <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.skylightEndFlashing}</td>
                    <td className="px-4 py-3"></td>
                    <td className="px-4 py-3 text-right">{formatNumber(results.skylightEndFlashing.totalLength)}</td>
                    <td className="px-4 py-3">{LABELS.m}</td>
                    <td className="px-4 py-3 text-right">-</td>
                    <td className="px-4 py-3 text-xs">{results.skylightEndFlashing.notes}</td>
                </tr>
            )}
            {results.skylightGableTrim && (
                <tr className="bg-white border-b">
                    <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.skylightGableTrim}</td>
                    <td className="px-4 py-3"></td>
                    <td className="px-4 py-3 text-right">{formatNumber(results.skylightGableTrim.totalLength)}</td>
                    <td className="px-4 py-3">{LABELS.m}</td>
                    <td className="px-4 py-3 text-right">-</td>
                    <td className="px-4 py-3 text-xs">{results.skylightGableTrim.notes}</td>
                </tr>
            )}
            {results.skylightGableWaterFlashing && (
                <tr className="bg-white border-b">
                    <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.skylightGableWaterFlashing}</td>
                    <td className="px-4 py-3"></td>
                    <td className="px-4 py-3 text-right">{formatNumber(results.skylightGableWaterFlashing.totalLength)}</td>
                    <td className="px-4 py-3">{LABELS.m}</td>
                    <td className="px-4 py-3 text-right">-</td>
                    <td className="px-4 py-3 text-xs">{results.skylightGableWaterFlashing.notes}</td>
                </tr>
            )}

            {/* Other Accessories Section */}
            <tr className="bg-slate-50">
                <td colSpan={6} className="px-4 py-2 font-bold text-slate-600">{LABELS.otherAccessoriesSectionTitle}</td>
            </tr>
            {results.insulation && (
                <tr className="bg-white border-b">
                    <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.insulation}</td>
                    <td className="px-4 py-3">{results.insulation.type}</td>
                    <td className="px-4 py-3 text-right">-</td>
                    <td className="px-4 py-3">{LABELS.m2}</td>
                    <td className="px-4 py-3 text-right">{formatNumber(results.insulation.quantity)}</td>
                    <td className="px-4 py-3"></td>
                </tr>
            )}
             <tr className="bg-white border-b">
              <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.innerGutterClip}</td>
              <td className="px-4 py-3">{results.innerGutterClip.description}</td>
              <td className="px-4 py-3 text-right">-</td>
              <td className="px-4 py-3">{LABELS.pieces}</td>
              <td className="px-4 py-3 text-right">{formatNumber(results.innerGutterClip.quantity)}</td>
              <td className="px-4 py-3"></td>
            </tr>
             <tr className="bg-white border-b">
              <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.outerGutterClip}</td>
              <td className="px-4 py-3">{results.outerGutterClip.description}</td>
              <td className="px-4 py-3 text-right">-</td>
              <td className="px-4 py-3">{LABELS.pieces}</td>
              <td className="px-4 py-3 text-right">{formatNumber(results.outerGutterClip.quantity)}</td>
              <td className="px-4 py-3"></td>
            </tr>
            {results.clampBoxes && (
                <tr className="bg-white border-b">
                    <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.clampBox}</td>
                    <td className="px-4 py-3">{results.clampBoxes.description}</td>
                    <td className="px-4 py-3 text-right">-</td>
                    <td className="px-4 py-3">{LABELS.boxes}</td>
                    <td className="px-4 py-3 text-right">{formatNumber(results.clampBoxes.quantity)}</td>
                    <td className="px-4 py-3 text-xs">
                        {LABELS.clampBoxBreakdownNote
                            .replace('{roof}', formatNumber(results.clampBoxes.breakdown.roof))
                            .replace('{gable}', formatNumber(results.clampBoxes.breakdown.gable))
                            .replace('{gutter}', formatNumber(results.clampBoxes.breakdown.gutter))}
                    </td>
                </tr>
            )}
            <tr className="bg-white border-b">
              <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.gableTrimSupport}</td>
              <td className="px-4 py-3 text-xs">{results.gableTrimSupport.description}</td>
              <td className="px-4 py-3 text-right">{formatNumber(results.gableTrimSupport.totalLength)}</td>
              <td className="px-4 py-3">{LABELS.m}</td>
              <td className="px-4 py-3 text-right">-</td>
              <td className="px-4 py-3"></td>
            </tr>
            {results.eaveClosures && (
                <tr className="bg-white border-b">
                    <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.eaveClosures}</td>
                    <td className="px-4 py-3"></td>
                    <td className="px-4 py-3 text-right">-</td>
                    <td className="px-4 py-3">{LABELS.sets}</td>
                    <td className="px-4 py-3 text-right">{formatNumber(results.eaveClosures.quantity)}</td>
                    <td className="px-4 py-3"></td>
                </tr>
            )}
            {results.roofFasteners && (
                <tr className="bg-white border-b">
                    <td className="px-4 py-3 font-semibold text-slate-900">{LABELS.roofFasteners}</td>
                    <td className="px-4 py-3"></td>
                    <td className="px-4 py-3 text-right">-</td>
                    <td className="px-4 py-3">{LABELS.pieces}</td>
                    <td className="px-4 py-3 text-right">{formatNumber(results.roofFasteners.quantity)}</td>
                    <td className="px-4 py-3"></td>
                </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end pt-4">
        <button 
            onClick={handleCopy}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-md shadow-sm transition-colors duration-200 ${copyStatus === LABELS.copied ? 'bg-green-600' : 'bg-blue-600 hover:bg-blue-700'}`}
        >
            <CopyIcon />
            {copyStatus}
        </button>
      </div>
    </div>
  );
};

export default ResultsDisplay;
