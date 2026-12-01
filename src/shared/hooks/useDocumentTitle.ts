import { useEffect } from "react";

const useDocumentTitle = (title: string) => {
  useEffect(() => {
    document.title = `${title} | Routesthenics`;
  }, [title]);
};

export default useDocumentTitle;
