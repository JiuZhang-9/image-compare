import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InspectorRow, InspectorSection } from "./Inspector";

describe("Inspector", () => {
  it("renders a flat section with a title and rows", () => {
    render(
      <InspectorSection title="文件">
        <InspectorRow label="尺寸" value="2400 × 1500" />
        <InspectorRow label="格式" value="JPEG" title="image/jpeg" />
      </InspectorSection>,
    );

    expect(screen.getByRole("heading", { name: "文件" })).toBeInTheDocument();
    expect(screen.getByText("尺寸")).toBeInTheDocument();
    expect(screen.getByText("2400 × 1500")).toBeInTheDocument();
    expect(screen.getByText("JPEG")).toHaveAttribute("title", "image/jpeg");
  });

  it("renders a section without a title", () => {
    render(
      <InspectorSection>
        <InspectorRow label="缩放" value="100%" />
      </InspectorSection>,
    );

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
  });
});
