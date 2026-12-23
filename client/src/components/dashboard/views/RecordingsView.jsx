import React, { useEffect, useState } from 'react';
import { Disc, ArrowRight, FileText } from 'lucide-react';
import { api } from '../../../services/api';
import { exportSummaryFile } from '../../../services/exportService';

export function RecordingsView({ onGoToSummaries, notify }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    api
      .getSummaries({ scope: 'mine' })
      .then((res) => setItems(res.summaries || []))
      .catch(() => {});
  }, []);

  return (
    <div className="flex-1 bg-white overflow-y-auto px-6 lg:px-10 py-7">
      <div className="max-w-[960px]">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-[22px] font-bold text-[#1D2433]">Recordings &amp; Transcripts</h1>
          <button
            type="button"
            onClick={onGoToSummaries}
            className="text-xs font-semibold text-[#0B5CFF] hover:underline inline-flex items-center gap-1"
          >
            Open Summaries <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="text-[13px] text-[#667085] mb-6">
          To keep Zoom Lite fast and lightweight on free hosting, sessions store searchable <strong>English text transcripts</strong> instead of heavy video files.
        </p>

        <div className="border border-[#EAECF0] rounded-2xl divide-y divide-[#F2F4F7]">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <Disc className="w-8 h-8 text-[#CBD5E1] mx-auto" />
              <p className="text-sm font-semibold text-[#344054]">No saved transcripts yet</p>
              <p className="text-xs text-[#667085]">
                Once a meeting finishes, its English transcript appears here and in <strong>Summaries</strong>.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="p-4 flex items-center justify-between gap-4 hover:bg-[#FAFBFD]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1D2433] truncate">{item.topic}</p>
                  <p className="text-xs text-[#667085] mt-0.5">
                    {item.formattedId} • {item.summary?.stats?.transcriptCount || 0} English lines •{' '}
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    exportSummaryFile(item, 'txt');
                    notify?.('Exported transcript (.txt)', 'success');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#D0D5DD] hover:bg-gray-50 text-xs font-semibold text-[#344054] inline-flex items-center gap-1.5 shrink-0"
                >
                  <FileText className="w-3.5 h-3.5" /> Download .txt
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
