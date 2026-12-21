// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useControllableState } from "./useControllableState.js";

describe("useControllableState", () => {
  it("owns the state when no value is given, and reports each change", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() =>
      useControllableState({ value: undefined, defaultValue: 1, onChange }),
    );
    expect(result.current[0]).toBe(1);
    act(() => result.current[1](2));
    expect(result.current[0]).toBe(2);
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it("only proposes changes when a value is given", () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ value }: { value: number }) => useControllableState({ value, defaultValue: 0, onChange }),
      { initialProps: { value: 5 } },
    );
    act(() => result.current[1](6));
    expect(result.current[0]).toBe(5);
    expect(onChange).toHaveBeenCalledWith(6);
    rerender({ value: 6 });
    expect(result.current[0]).toBe(6);
  });

  it("treats null and an empty array as controlled values", () => {
    const { result } = renderHook(() =>
      useControllableState<string[] | null>({ value: null, defaultValue: ["x"] }),
    );
    expect(result.current[0]).toBeNull();
    const { result: list } = renderHook(() =>
      useControllableState<string[]>({ value: [], defaultValue: ["x"] }),
    );
    expect(list.current[0]).toEqual([]);
  });

  it("resolves updater functions against the latest value, also within one batch", () => {
    const { result } = renderHook(() =>
      useControllableState({ value: undefined, defaultValue: 0 }),
    );
    act(() => {
      result.current[1]((n) => n + 1);
      result.current[1]((n) => n + 1);
    });
    expect(result.current[0]).toBe(2);
  });

  it("calls the newest onChange without changing the setter", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { result, rerender } = renderHook(
      ({ onChange }: { onChange: (next: number) => void }) =>
        useControllableState({ value: undefined, defaultValue: 0, onChange }),
      { initialProps: { onChange: first } },
    );
    const setter = result.current[1];
    rerender({ onChange: second });
    expect(result.current[1]).toBe(setter);
    act(() => setter(1));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(1);
  });
});
