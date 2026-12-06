import { useRef } from 'react';
import { FaCloudUploadAlt, FaFileAlt, FaTimes } from 'react-icons/fa';

const FileDropzone = ({
  file,
  onChange,
  accept = 'image/*,.pdf',
  hint = 'JPG, PNG, or PDF up to 5MB',
  required = false,
  id,
}) => {
  const inputRef = useRef(null);

  const handleFile = (selected) => {
    onChange(selected || null);
  };

  return (
    <div>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        required={required && !file}
        onChange={(e) => handleFile(e.target.files?.[0] || null)}
        className="sr-only"
      />
      {file ? (
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-primary/35 bg-primary-soft/40">
          <div className="flex items-center gap-3 min-w-0">
            <div className="grid place-items-center w-9 h-9 rounded-lg bg-primary-soft text-primary shrink-0">
              <FaFileAlt size={15} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
              <p className="text-xs text-muted num">{(file.size / 1024).toFixed(1)} KB</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              handleFile(null);
              if (inputRef.current) inputRef.current.value = '';
            }}
            aria-label="Remove file"
            className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-danger-soft transition shrink-0"
          >
            <FaTimes size={13} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full flex flex-col items-center justify-center gap-1.5 px-4 py-6 rounded-xl border border-dashed border-border-strong bg-surface-2/50 hover:bg-surface-2 hover:border-primary/60 transition cursor-pointer text-center"
        >
          <FaCloudUploadAlt className="text-muted text-xl" />
          <span className="text-sm font-medium text-foreground">Click to choose a file</span>
          <span className="text-xs text-muted">{hint}</span>
        </button>
      )}
    </div>
  );
};

export default FileDropzone;
