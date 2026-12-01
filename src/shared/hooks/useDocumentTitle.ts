import { useEffect } from "react";

const useDocumentTitle = (title: string) => {
  useEffect(() => {
    document.title = `${title} | CalisTech`;
  }, [title]);
};

export default useDocumentTitle;
