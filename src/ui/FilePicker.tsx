import { useRef, type ReactNode } from "react";
import { Button, type ButtonProps } from "./Button";

type FilePickerProps = Omit<ButtonProps, "onClick" | "children"> & {
  label: string;
  onFiles: (files: FileList) => void;
  accept?: string;
  multiple?: boolean;
  children: ReactNode;
};

export function FilePicker({
  label,
  onFiles,
  accept = "image/*",
  multiple = true,
  children,
  ...buttonProps
}: FilePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <Button
        {...buttonProps}
        aria-label={label}
        onClick={() => inputRef.current?.click()}
      >
        {children}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        hidden
        onChange={(event) => {
          const files = event.target.files;
          if (files) {
            onFiles(files);
          }
          event.target.value = "";
        }}
      />
    </>
  );
}
