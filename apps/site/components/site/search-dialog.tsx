"use client";
import { useStaticSearch } from "fumadocs-core/search/client";
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  type SharedProps,
} from "fumadocs-ui/components/dialog/search";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Searches the index exported by app/api/search in the browser; no search server needed. */
export default function StaticSearchDialog(props: SharedProps) {
  const search = useStaticSearch({ from: basePath + "/api/search/" });
  return (
    <SearchDialog {...search} {...props}>
      {/* A blurred glass palette (docs.css) over the dimmed page (Fumadocs' overlay token). */}
      <SearchDialogOverlay />
      <SearchDialogContent className="od-glass od-glass-edge od-search-palette">
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList />
      </SearchDialogContent>
    </SearchDialog>
  );
}
