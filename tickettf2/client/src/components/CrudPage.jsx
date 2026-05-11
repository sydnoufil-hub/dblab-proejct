import { useMemo, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import AppLayout from "../layouts/AppLayout";
import { useCrudResource } from "../hooks/useCrudResource";
import { listResource } from "../services/resources";

export default function CrudPage({ config }) {
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => buildInitialForm(config.fields));
  const [localError, setLocalError] = useState("");

  const idField = config.idField;
  const {
    rows,
    loading,
    error,
    createItem,
    updateItem,
    deleteItem
  } = useCrudResource(config.resource);
  const optionFields = useMemo(() => config.fields.filter((field) => field.optionsResource && !field.optionsFilterBy), [config.fields]);
  const dependentOptionFields = useMemo(() => config.fields.filter((field) => field.optionsResource && field.optionsFilterBy), [config.fields]);
  const fieldByKey = useMemo(() => Object.fromEntries(config.fields.map((field) => [field.key, field])), [config.fields]);

  const [optionRowsByField, setOptionRowsByField] = useState({});
  const { data: initialOptionRows = {} } = useQuery({
    queryKey: ["crud-options", config.resource],
    queryFn: async () => {
      const entries = await Promise.all(
        optionFields.map(async (field) => {
          const rows = await listResource(field.optionsResource);
          return [field.key, Array.isArray(rows) ? rows : []];
        })
      );
      return Object.fromEntries(entries);
    },
    enabled: optionFields.length > 0
  });

  useEffect(() => {
    setOptionRowsByField(initialOptionRows || {});
  }, [initialOptionRows]);

  useEffect(() => {
    setEditingId(null);
    setForm(buildInitialForm(config.fields));
    setLocalError("");
    setOptionRowsByField({});
  }, [config.resource, config.fields]);

  // fetch dependent option lists when their source values change
  useEffect(() => {
    if (!dependentOptionFields || dependentOptionFields.length === 0) return;
    dependentOptionFields.forEach((field) => {
      const sourceKey = field.optionsFilterBy.sourceField;
      const paramName = field.optionsFilterBy.paramName || sourceKey;
      const sourceVal = form[sourceKey];
      if (!sourceVal) {
        setOptionRowsByField((prev) => ({ ...prev, [field.key]: [] }));
        return;
      }
      listResource(field.optionsResource, { [paramName]: sourceVal })
        .then((rows) => setOptionRowsByField((prev) => ({ ...prev, [field.key]: Array.isArray(rows) ? rows : [] })))
        .catch(() => setOptionRowsByField((prev) => ({ ...prev, [field.key]: [] })));
    });
  }, [form, dependentOptionFields]);

  const tableColumns = useMemo(() => config.columns || config.fields.map((f) => ({ key: f.key, label: f.label })), [config.columns, config.fields]);

  function clearDependentFields(sourceKey, nextForm) {
    const dependentFields = config.fields.filter((field) => field.optionsFilterBy?.sourceField === sourceKey);
    if (dependentFields.length === 0) {
      return nextForm;
    }

    const updated = { ...nextForm };
    dependentFields.forEach((field) => {
      updated[field.key] = "";
    });
    return updated;
  }

  function startEdit(row) {
    setEditingId(row[idField]);
    const next = {};
    config.fields.forEach((field) => {
      next[field.key] = formatFieldValue(row[field.key], field);
    });
    if (row.screen_theater_id !== undefined && row.screen_theater_id !== null) {
      next.theater_id = String(row.screen_theater_id);
    }
    setForm(next);
  }

  function resetForm() {
    setEditingId(null);
    setForm(buildInitialForm(config.fields));
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this record?")) {
      return;
    }
    try {
      await deleteItem(id);
    } catch (err) {
      setLocalError(err.message);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLocalError("");
    try {
      // Custom validation: check for unique transaction_id on create (payments only)
      if (config.resource === "payments" && !editingId) {
        const transactionIdField = config.fields.find(f => f.key === "transaction_id");
        if (transactionIdField && transactionIdField.validate === "unique-transaction-id") {
          const newTransactionId = form.transaction_id?.trim();
          if (newTransactionId) {
            const existingTransaction = rows.find(row => row.transaction_id === newTransactionId);
            if (existingTransaction) {
              setLocalError(`Transaction ID "${newTransactionId}" already exists. Please use a different one.`);
              return;
            }
          }
        }
      }

      // Custom validation: check for duplicate theaters (name or location)
      if (config.resource === "theaters" && !editingId) {
        const theatreName = form.name?.trim().toLowerCase();
        const theatreLocation = form.location?.trim().toLowerCase();
        const existingTheatre = rows.find(
          row => row.name?.toLowerCase() === theatreName || row.location?.toLowerCase() === theatreLocation
        );
        if (existingTheatre) {
          setLocalError("Theatre already exists. Please use a different name or location.");
          return;
        }
      }

      // Custom validation: check for duplicate screens (theatre_id + screen_number combination)
      if (config.resource === "screens" && !editingId) {
        const theatreId = Number(form.theater_id);
        const screenNumber = Number(form.screen_number);
        const existingScreen = rows.find(
          row => row.theater_id === theatreId && row.screen_number === screenNumber
        );
        if (existingScreen) {
          setLocalError("Screen already exists for this theatre. Please use a different screen number.");
          return;
        }
      }

      // Custom validation: check for duplicate seats (screen_id + seat_number combination)
      if (config.resource === "seats" && !editingId) {
        const screenId = Number(form.screen_id);
        const seatNumber = form.seat_number?.trim();
        const existingSeat = rows.find(
          row => row.screen_id === screenId && row.seat_number === seatNumber
        );
        if (existingSeat) {
          setLocalError("Seat already exists for this screen. Please use a different seat number.");
          return;
        }
      }

      const payload = {};
      config.fields.forEach((field) => {
        if (field.virtual) return; // do not send virtual fields to server
        const raw = form[field.key];
        if (field.omitOnCreate && !editingId) {
          return;
        }
        if (field.omitOnEdit && editingId) {
          return;
        }
        if (field.stripIfEmpty && raw === "") {
          return;
        }
        // Convert to number only for numeric fields or select fields with numeric options (from resources)
        if (field.type === "number" && raw !== "") {
          payload[field.key] = Number(raw);
        } else if (field.type === "select" && !field.staticOptions && raw !== "") {
          // Only convert to number for select fields that reference resources (which typically have numeric IDs)
          payload[field.key] = Number(raw);
        } else {
          payload[field.key] = raw;
        }
      });

      if (editingId) {
        await updateItem(editingId, payload);
      } else {
        await createItem(payload);
      }

      resetForm();
    } catch (err) {
      setLocalError(err.message);
    }
  }

  function getDisplayValue(row, column, field) {
    const key = field?.key || column.key;

    if (!field?.optionsResource) {
      return String(row[key] ?? "");
    }

    const options = optionRowsByField[field.key] || [];
    const optionValueField = field.optionValueField || "id";
    const optionLabelField = field.optionLabelField || "name";
    const match = options.find((option) => String(option[optionValueField]) === String(row[key]));
    return String(match?.[optionLabelField] ?? row[key] ?? "");
  }

  return (
    <AppLayout title={config.title}>
      <section className="crud-grid">
        <form onSubmit={handleSubmit} className="panel">
          <h3>{editingId ? `Edit ${config.title}` : `Create ${config.title}`}</h3>
          <div className="form-grid">
            {config.fields.map((field) => {
              if ((editingId && field.omitOnEdit) || (!editingId && field.omitOnCreate)) {
                return null;
              }
              if (field.type === "select") {
                const staticOptions = field.staticOptions || [];
                const resourceOptions = optionRowsByField[field.key] || [];
                const options = staticOptions.length > 0 ? staticOptions : resourceOptions;
                const optionValueField = staticOptions.length > 0 ? "value" : (field.optionValueField || "id");
                const optionLabelField = staticOptions.length > 0 ? "label" : (field.optionLabelField || "name");
                return (
                  <label key={field.key}>
                    <span>{field.label}</span>
                    <select
                      required={Boolean(field.required)}
                      disabled={Boolean(field.optionsFilterBy && !form[field.optionsFilterBy.sourceField])}
                      value={form[field.key]}
                      onChange={(e) => setForm((prev) => {
                        setLocalError("");
                        const next = { ...prev, [field.key]: e.target.value };
                        return clearDependentFields(field.key, next);
                      })}
                    >
                      <option value="">Select {field.label}</option>
                      {options.map((option) => (
                        <option key={option[optionValueField]} value={option[optionValueField]}>
                          {option[optionLabelField]}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              }
              return (
                <label key={field.key}>
                  <span>{field.label}</span>
                  <input
                    type={field.type || "text"}
                    required={Boolean(field.required)}
                    value={form[field.key]}
                    onChange={(e) => setForm((prev) => {
                      setLocalError("");
                      return { ...prev, [field.key]: e.target.value };
                    })}
                  />
                </label>
              );
            })}
          </div>
          <div className="actions">
            <button type="submit">{editingId ? "Update" : "Create"}</button>
            <button type="button" onClick={resetForm}>
              Clear
            </button>
          </div>
          {localError || error ? <p className="error">{localError || error}</p> : null}
        </form>

        <div className="panel table-wrap">
          <h3>{config.title} List</h3>
          {loading ? <p>Loading...</p> : null}
          {!loading ? (
            <table>
              <thead>
                <tr>
                  {tableColumns.map((col) => (
                    <th key={col.key}>{col.label}</th>
                  ))}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row[idField]}>
                    {tableColumns.map((col) => (
                      <td key={`${row[idField]}-${col.key}`}>{getDisplayValue(row, col, fieldByKey[col.key])}</td>
                    ))}
                    <td className="actions-inline">
                      <button type="button" onClick={() => startEdit(row)}>
                        Edit
                      </button>
                      <button type="button" onClick={() => handleDelete(row[idField])}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </div>
      </section>
    </AppLayout>
  );
}

function buildInitialForm(fields) {
  return fields.reduce((acc, field) => {
    acc[field.key] = "";
    return acc;
  }, {});
}

function formatFieldValue(value, field) {
  if (value === null || value === undefined) {
    return "";
  }

  if (field.type === "select") {
    return String(value);
  }

  if (field.type === "date") {
    return String(value).slice(0, 10);
  }

  if (field.type === "datetime-local") {
    return String(value).slice(0, 16);
  }

  return value;
}
