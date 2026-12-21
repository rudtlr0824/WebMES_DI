import {
  HtmlEditor,
  Toolbar,
  MediaResizing,
  ImageUpload,
  Item,
} from "devextreme-react/html-editor";
import "./rich-text-editor.scss";
import type { EditorProps } from "./types";

const headerValues = [false, 1, 2, 3, 4, 5];

const headerOptions = {
  inputAttr: {
    "aria-label": "Font family",
  },
};

export const RichTextEditor: React.FC<EditorProps> = ({
  value,
  onValueChange,
}) => {
  return (
    <HtmlEditor
      className="rich-text-editor"
      height={"100%"}
      placeholder="내용을 입력해주세요."
      value={value}
      onValueChange={onValueChange}
    >
      <MediaResizing enabled={true} />
      <ImageUpload tabs={["file", "url"]} fileUploadMode="base64" />
      <Toolbar>
        <Item name="undo" />
        <Item name="redo" />
        <Item
          name="header"
          acceptedValues={headerValues}
          options={headerOptions}
          // component={() => <Select />}
        />
        <Item name="bold" />
        <Item name="italic" />
        <Item name="strike" />
        <Item name="underline" />
        <Item name="alignLeft" />
        <Item name="alignCenter" />
        <Item name="alignRight" />
        <Item name="alignJustify" />
        <Item name="orderedList" />
        <Item name="bulletList" />
        <Item name="color" />
        <Item name="background" />
        <Item name="link" />
        <Item name="image" />
        <Item name="codeBlock" />
        <Item name="blockquote" />
        <Item name="clear" />
      </Toolbar>
    </HtmlEditor>
  );
};
