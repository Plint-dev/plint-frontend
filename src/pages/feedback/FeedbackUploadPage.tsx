import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';

import {
  MAX_CSV_BYTES,
  decodeCsv,
  findOverflowRow,
  guessColumn,
  parseCsv,
} from '@/components/feedback/parseCsv';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import { useMember } from '@/features/auth/member';
import { cn } from '@/lib/cn';
import { canManageFeedback } from '@/lib/permission';

import type { CsvTable } from '@/components/feedback/parseCsv';

interface CsvFile extends CsvTable {
  name: string;
}

const PREVIEW_ROWS = 3;

const isCsvFile = (file: File) => file.name.toLowerCase().endsWith('.csv');

// 13d 사용자 피드백 · CSV 업로드 (대표 관리자)
const FeedbackUploadPage = () => {
  const { team } = useMember();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  // 읽는 중에 다른 파일을 고르면 앞 파일 결과는 버림
  const readCountRef = useRef(0);

  const [csv, setCsv] = useState<CsvFile | null>(null);
  const [fileError, setFileError] = useState<string>();
  const [isDragging, setIsDragging] = useState(false);
  const [contentColumn, setContentColumn] = useState('');
  const [dateColumn, setDateColumn] = useState('');
  const [sourceColumn, setSourceColumn] = useState('');
  const [contentError, setContentError] = useState<string>();
  const [isImporting, setIsImporting] = useState(false);

  const readFile = async (file: File) => {
    const readCount = ++readCountRef.current;
    setFileError(undefined);
    if (!isCsvFile(file)) {
      setFileError('CSV 파일만 올릴 수 있어요.');
      return;
    }
    // 아주 큰 파일은 읽기 전에 막음 (행 수는 읽으면서 10,000행을 넘는 순간 멈춤)
    if (file.size > MAX_CSV_BYTES) {
      setFileError('파일이 너무 커요. 20MB 이하 CSV만 올릴 수 있어요.');
      return;
    }
    const buffer = await file.arrayBuffer();
    if (readCount !== readCountRef.current) return;
    const text = decodeCsv(buffer);
    if (text === null) {
      setFileError('파일 인코딩(UTF-8)을 확인해 주세요.');
      return;
    }
    const table = parseCsv(text);
    if (table.isTooLong) {
      setFileError('한 번에 최대 10,000행까지 업로드할 수 있습니다.');
      return;
    }
    if (table.hasUnclosedQuote) {
      setFileError(
        '따옴표(")가 닫히지 않은 칸이 있어요. 파일을 확인해 주세요.',
      );
      return;
    }
    if (table.rows.length === 0) {
      setFileError('데이터가 비어 있는 CSV 파일입니다.');
      return;
    }
    const overflowRow = findOverflowRow(table);
    if (overflowRow) {
      setFileError(
        `${overflowRow}번째 데이터 행(열 이름 줄 제외)의 칸 수가 열 이름보다 많아요. 파일을 확인해 주세요.`,
      );
      return;
    }
    setCsv({ ...table, name: file.name });
    setContentColumn('');
    setDateColumn(guessColumn(table.headers, /date|날짜|일시|작성일/));
    setSourceColumn(guessColumn(table.headers, /source|store|출처|채널/));
    setContentError(undefined);
  };

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void readFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void readFile(file);
  };

  const handleImport = () => {
    if (!csv || isImporting) return;
    if (!contentColumn) {
      setContentError('내용 열을 지정해 주세요');
      return;
    }
    // TODO: CSV 가져오기 API 연결. 실패하면 "데이터를 가져오는 중 오류가 발생했습니다. 다시 시도해 주세요." 토스트, 파일 유지
    // 날짜가 비었거나 형식이 틀린 행은 서버가 가져온 시각으로 채움 · 출처를 고르지 않으면 설문 CSV
    setIsImporting(true);
    showToast({
      message: `${csv.rows.length.toLocaleString()}건을 가져왔어요. 주제별로 나누고 있어요`,
    });
    navigate('/feedback');
  };

  // 대표 관리자가 아니면 주소로 들어와도 목록으로
  if (!canManageFeedback(team)) {
    return <Navigate to="/feedback" replace />;
  }

  const columnOptions = (placeholder: string) => [
    { value: '', label: placeholder },
    // 열 이름이 겹쳐도 고를 수 있게 값은 열 번호
    ...(csv?.headers ?? []).map((header, index) => ({
      value: String(index),
      label: header,
    })),
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageTop>
        <div className="flex flex-col gap-1">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            CSV 올리기
          </h1>
          <Link
            to="/feedback"
            className="self-start text-[13px] leading-normal text-fg-sub hover:text-fg"
          >
            ← 사용자 피드백
          </Link>
        </div>
      </PageTop>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={handleFileInput}
      />

      {csv ? (
        <div className="flex items-center gap-3 rounded-xl bg-subtle px-4 py-3.5">
          <span className="flex items-center gap-1.5 text-xs leading-normal font-medium text-success">
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-success"
            />
            올림
          </span>
          <span className="min-w-0 flex-1 truncate font-mono text-[13px] leading-normal">
            {csv.name}
          </span>
          <span className="text-[13px] leading-normal text-fg-sub">
            {csv.rows.length.toLocaleString()}행
          </span>
          <Button
            variant="outline"
            size="sm"
            className="border-transparent"
            onClick={() => fileInputRef.current?.click()}
          >
            다른 파일
          </Button>
        </div>
      ) : (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={cn(
            'flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-14 leading-normal',
            isDragging
              ? 'border-primary bg-primary-soft'
              : 'border-border-strong bg-surface',
          )}
        >
          <p className="text-sm font-medium">
            CSV 파일을 여기에 끌어다 놓으세요
          </p>
          <p className="text-xs text-fg-sub">
            설문 결과처럼 피드백이 한 행에 하나씩 있는 파일 · 최대 10,000행
          </p>
          <Button
            variant="secondary"
            size="lg"
            className="my-1"
            onClick={() => fileInputRef.current?.click()}
          >
            파일 선택
          </Button>
        </div>
      )}
      {fileError && (
        <p role="alert" className="-mt-3 text-xs leading-normal text-danger">
          {fileError}
        </p>
      )}

      {csv && (
        <>
          <section
            aria-labelledby="csv-mapping-title"
            className="flex flex-col gap-3"
          >
            <h2
              id="csv-mapping-title"
              className="text-sm leading-normal font-semibold"
            >
              어느 열이 무엇인지 알려 주세요
            </h2>
            <div className="grid grid-cols-3 gap-3">
              <Select
                variant="dialog"
                label="내용 (필수)"
                value={contentColumn}
                options={columnOptions('열을 골라 주세요')}
                error={contentError}
                onChange={(event) => {
                  setContentColumn(event.target.value);
                  setContentError(undefined);
                }}
              />
              <Select
                variant="dialog"
                label="날짜"
                value={dateColumn}
                options={columnOptions('지정 안 함')}
                onChange={(event) => setDateColumn(event.target.value)}
              />
              <Select
                variant="dialog"
                label="출처"
                value={sourceColumn}
                options={columnOptions('설문 CSV로 지정')}
                onChange={(event) => setSourceColumn(event.target.value)}
              />
            </div>
          </section>

          <section
            aria-labelledby="csv-preview-title"
            className="flex flex-col gap-3"
          >
            <h2
              id="csv-preview-title"
              className="text-sm leading-normal font-semibold"
            >
              미리보기 (처음 {Math.min(PREVIEW_ROWS, csv.rows.length)}행)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px] leading-normal">
                <thead>
                  <tr className="bg-subtle text-left">
                    {csv.headers.map((header, index) => (
                      <th
                        // 열 이름이 겹칠 수 있어서 열 번호로 구분
                        key={index}
                        scope="col"
                        className={cn(
                          'px-4 py-2.5 font-mono text-xs font-normal whitespace-nowrap',
                          [contentColumn, dateColumn, sourceColumn].includes(
                            String(index),
                          )
                            ? 'text-fg'
                            : 'text-fg-sub',
                        )}
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {csv.rows.slice(0, PREVIEW_ROWS).map((row, rowIndex) => (
                    <tr key={rowIndex} className="border-b border-line">
                      {csv.headers.map((_, cellIndex) => (
                        <td
                          key={cellIndex}
                          className="max-w-[420px] truncate px-4 py-3"
                        >
                          {row[cellIndex] ?? ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <div className="flex justify-end gap-2">
        <Button
          variant="secondary"
          size="md"
          onClick={() => navigate('/feedback')}
        >
          취소
        </Button>
        <Button
          size="md"
          disabled={!csv}
          isLoading={isImporting}
          onClick={handleImport}
        >
          {csv ? `${csv.rows.length.toLocaleString()}건 가져오기` : '가져오기'}
        </Button>
      </div>
    </div>
  );
};

export default FeedbackUploadPage;
