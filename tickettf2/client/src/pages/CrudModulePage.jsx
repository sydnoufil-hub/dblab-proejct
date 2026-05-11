import { useMemo } from "react";
import { useParams } from "react-router-dom";
import CrudPage from "../components/CrudPage";
import { crudConfigs } from "../config/crudConfigs";

export default function CrudModulePage({ module: moduleProp }) {
  const params = useParams();
  const moduleName = moduleProp || params.module;
  const config = useMemo(() => crudConfigs[moduleName], [moduleName]);

  if (!config) {
    return <div className="auth-page">Unknown module.</div>;
  }

  return <CrudPage key={moduleName} config={config} />;
}
