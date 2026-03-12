import { useEffect, useState } from "react";

const defaultFilters = {
  status: "",
  category: "",
  priority: ""
};

const defaultCreateForm = {
  title: "",
  description: "",
  category: "safety",
  priority: "medium",
  location: ""
};

export default function ObservationsView({
  data,
  loading,
  error,
  onRefresh,
  onCreate,
  onCreateAttachment,
  onCreateComment,
  onUpdateObservation,
  onLoadObservationDetail
}) {
  const [filters, setFilters] = useState(defaultFilters);
  const [createForm, setCreateForm] = useState(defaultCreateForm);
  const [createError, setCreateError] = useState("");
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [detailState, setDetailState] = useState({
    loading: false,
    error: "",
    observation: null,
    tasks: [],
    activity: [],
    comments: [],
    attachments: []
  });
  const [editForm, setEditForm] = useState({
    description: "",
    location: "",
    priority: "medium",
    status: "open"
  });
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState("");
  const [commentForm, setCommentForm] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentError, setCommentError] = useState("");
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [attachmentSubmitting, setAttachmentSubmitting] = useState(false);
  const [attachmentError, setAttachmentError] = useState("");

  useEffect(() => {
    if (!data?.items?.length) {
      setSelectedId(null);
      setDetailState({
        loading: false,
        error: "",
        observation: null,
        tasks: [],
        activity: [],
        comments: [],
        attachments: []
      });
      return;
    }

    const hasSelected = data.items.some((item) => item.id === selectedId);
    if (!hasSelected) {
      void handleSelectObservation(data.items[0].id);
    }
  }, [data]);

  useEffect(() => {
    if (!detailState.observation) {
      return;
    }

    setEditForm({
      description: detailState.observation.description,
      location: detailState.observation.location,
      priority: detailState.observation.priority,
      status: detailState.observation.status
    });
  }, [detailState.observation]);

  async function handleCreate(event) {
    event.preventDefault();
    setCreateError("");
    setCreateSubmitting(true);
    try {
      await onCreate(createForm);
      setCreateForm(defaultCreateForm);
    } catch (issue) {
      setCreateError(issue.message);
    } finally {
      setCreateSubmitting(false);
    }
  }

  async function handleSelectObservation(id) {
    setSelectedId(id);
    setDetailState((current) => ({
      ...current,
      loading: true,
      error: ""
    }));

    try {
      const payload = await onLoadObservationDetail(id);
      setDetailState({
        loading: false,
        error: "",
        observation: payload.observation,
        tasks: payload.tasks,
        activity: payload.activity,
        comments: payload.comments,
        attachments: payload.attachments
      });
    } catch (issue) {
      setDetailState({
        loading: false,
        error: issue.message,
        observation: null,
        tasks: [],
        activity: [],
        comments: [],
        attachments: []
      });
    }
  }

  async function handleSaveChanges(event) {
    event.preventDefault();
    if (!selectedId) {
      return;
    }

    setEditError("");
    setEditSubmitting(true);
    try {
      await onUpdateObservation(selectedId, editForm);
      const refreshed = await onLoadObservationDetail(selectedId);
      setDetailState({
        loading: false,
        error: "",
        observation: refreshed.observation,
        tasks: refreshed.tasks,
        activity: refreshed.activity,
        comments: refreshed.comments,
        attachments: refreshed.attachments
      });
    } catch (issue) {
      setEditError(issue.message);
    } finally {
      setEditSubmitting(false);
    }
  }

  async function handleCommentSubmit(event) {
    event.preventDefault();
    if (!selectedId || !commentForm.trim()) {
      return;
    }

    setCommentError("");
    setCommentSubmitting(true);
    try {
      await onCreateComment(selectedId, { content: commentForm.trim() });
      setCommentForm("");
      const refreshed = await onLoadObservationDetail(selectedId);
      setDetailState({
        loading: false,
        error: "",
        observation: refreshed.observation,
        tasks: refreshed.tasks,
        activity: refreshed.activity,
        comments: refreshed.comments,
        attachments: refreshed.attachments
      });
    } catch (issue) {
      setCommentError(issue.message);
    } finally {
      setCommentSubmitting(false);
    }
  }

  async function handleAttachmentSubmit(event) {
    event.preventDefault();
    if (!selectedId || !attachmentFile) {
      return;
    }

    setAttachmentError("");
    setAttachmentSubmitting(true);
    try {
      await onCreateAttachment(selectedId, attachmentFile);
      setAttachmentFile(null);
      const refreshed = await onLoadObservationDetail(selectedId);
      setDetailState({
        loading: false,
        error: "",
        observation: refreshed.observation,
        tasks: refreshed.tasks,
        activity: refreshed.activity,
        comments: refreshed.comments,
        attachments: refreshed.attachments
      });
    } catch (issue) {
      setAttachmentError(issue.message);
    } finally {
      setAttachmentSubmitting(false);
    }
  }

  return (
    <section className="stack">
      <header className="panel header-panel">
        <div>
          <p className="eyebrow">Observations</p>
          <h1>Incoming field reports</h1>
        </div>
        <div className="toolbar">
          <select
            value={filters.status}
            onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
          >
            <option value="">All statuses</option>
            <option value="open">open</option>
            <option value="in_progress">in_progress</option>
            <option value="resolved">resolved</option>
            <option value="closed">closed</option>
          </select>
          <select
            value={filters.category}
            onChange={(event) =>
              setFilters((current) => ({ ...current, category: event.target.value }))
            }
          >
            <option value="">All categories</option>
            <option value="safety">safety</option>
            <option value="quality">quality</option>
            <option value="maintenance">maintenance</option>
            <option value="incident">incident</option>
          </select>
          <select
            value={filters.priority}
            onChange={(event) =>
              setFilters((current) => ({ ...current, priority: event.target.value }))
            }
          >
            <option value="">All priorities</option>
            <option value="low">low</option>
            <option value="medium">medium</option>
            <option value="high">high</option>
            <option value="critical">critical</option>
          </select>
          <button className="secondary-button" onClick={() => onRefresh(filters)} type="button">
            Apply filters
          </button>
        </div>
      </header>

      <div className="observations-layout">
        <section className="panel">
          <div className="panel-heading">
            <h2>Observation list</h2>
            <span>{data?.total ?? 0} items</span>
          </div>

          {loading ? <p>Loading observations...</p> : null}
          {error ? <p className="form-error">{error}</p> : null}

          <div className="item-list">
            {data?.items?.map((item) => (
              <button
                className={`list-card selectable-card ${selectedId === item.id ? "active-card" : ""}`}
                key={item.id}
                onClick={() => void handleSelectObservation(item.id)}
                type="button"
              >
                <div className="list-card-header">
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.location}</p>
                  </div>
                  <span className={`status-pill ${item.status}`}>{item.status}</span>
                </div>
                <p className="list-copy">{item.description}</p>
                <div className="list-meta">
                  <span>{item.category}</span>
                  <span>{item.priority}</span>
                  <span>#{item.id}</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <div className="stack">
          <section className="panel">
            <div className="panel-heading">
              <h2>Create observation</h2>
              <span>New report</span>
            </div>

            <form className="stacked-form" onSubmit={handleCreate}>
              <label>
                Title
                <input
                  value={createForm.title}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, title: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Description
                <textarea
                  rows="4"
                  value={createForm.description}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, description: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Category
                <select
                  value={createForm.category}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, category: event.target.value }))
                  }
                >
                  <option value="safety">safety</option>
                  <option value="quality">quality</option>
                  <option value="maintenance">maintenance</option>
                  <option value="incident">incident</option>
                </select>
              </label>
              <label>
                Priority
                <select
                  value={createForm.priority}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, priority: event.target.value }))
                  }
                >
                  <option value="low">low</option>
                  <option value="medium">medium</option>
                  <option value="high">high</option>
                  <option value="critical">critical</option>
                </select>
              </label>
              <label>
                Location
                <input
                  value={createForm.location}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, location: event.target.value }))
                  }
                  required
                />
              </label>

              {createError ? <p className="form-error">{createError}</p> : null}

              <button className="primary-button" disabled={createSubmitting} type="submit">
                {createSubmitting ? "Saving..." : "Create observation"}
              </button>
            </form>
          </section>

          <section className="panel">
            <div className="panel-heading">
              <h2>Observation detail</h2>
              <span>{detailState.observation ? `#${detailState.observation.id}` : "Select one"}</span>
            </div>

            {detailState.loading ? <p>Loading observation detail...</p> : null}
            {detailState.error ? <p className="form-error">{detailState.error}</p> : null}

            {detailState.observation ? (
              <form className="stacked-form" onSubmit={handleSaveChanges}>
                <div className="detail-summary">
                  <div>
                    <p className="eyebrow">Selected observation</p>
                    <h3>{detailState.observation.title}</h3>
                  </div>
                  <span className={`status-pill ${detailState.observation.status}`}>
                    {detailState.observation.status}
                  </span>
                </div>

                <label>
                  Description
                  <textarea
                    rows="5"
                    value={editForm.description}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, description: event.target.value }))
                    }
                    required
                  />
                </label>
                <label>
                  Location
                  <input
                    value={editForm.location}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, location: event.target.value }))
                    }
                    required
                  />
                </label>
                <label>
                  Priority
                  <select
                    value={editForm.priority}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, priority: event.target.value }))
                    }
                  >
                    <option value="low">low</option>
                    <option value="medium">medium</option>
                    <option value="high">high</option>
                    <option value="critical">critical</option>
                  </select>
                </label>
                <label>
                  Status
                  <select
                    value={editForm.status}
                    onChange={(event) =>
                      setEditForm((current) => ({ ...current, status: event.target.value }))
                    }
                  >
                    <option value="open">open</option>
                    <option value="in_progress">in_progress</option>
                    <option value="resolved">resolved</option>
                    <option value="closed">closed</option>
                  </select>
                </label>

                <div className="list-meta">
                  <span>{detailState.observation.category}</span>
                  <span>Created by #{detailState.observation.created_by}</span>
                  <span>{new Date(detailState.observation.created_at).toLocaleString()}</span>
                </div>

                {editError ? <p className="form-error">{editError}</p> : null}

                <button className="primary-button" disabled={editSubmitting} type="submit">
                  {editSubmitting ? "Updating..." : "Save changes"}
                </button>
              </form>
            ) : (
              <p className="muted-copy">
                Select an observation from the list to inspect and edit it.
              </p>
            )}
          </section>

          <section className="panel">
            <div className="panel-heading">
              <h2>Related tasks</h2>
              <span>{detailState.tasks.length} items</span>
            </div>

            {detailState.tasks.length > 0 ? (
              <div className="item-list compact-list">
                {detailState.tasks.map((task) => (
                  <article className="list-card" key={task.id}>
                    <div className="list-card-header">
                      <div>
                        <h3>Task #{task.id}</h3>
                        <p>Assigned to {task.assigned_user}</p>
                      </div>
                      <span className={`status-pill ${task.status}`}>{task.status}</span>
                    </div>
                    <p className="list-copy">{task.notes || "No notes added yet."}</p>
                    <div className="list-meta">
                      <span>Due: {new Date(task.due_date).toLocaleString()}</span>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="muted-copy">
                No tasks are currently linked to this observation.
              </p>
            )}
          </section>

          <section className="panel">
            <div className="panel-heading">
              <h2>Attachments</h2>
              <span>{detailState.attachments.length} files</span>
            </div>

            {detailState.observation ? (
              <>
                <form className="stacked-form" onSubmit={handleAttachmentSubmit}>
                  <label>
                    Upload image
                    <input
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(event) => setAttachmentFile(event.target.files?.[0] || null)}
                      type="file"
                    />
                  </label>

                  {attachmentError ? <p className="form-error">{attachmentError}</p> : null}

                  <button className="primary-button" disabled={attachmentSubmitting} type="submit">
                    {attachmentSubmitting ? "Uploading..." : "Add attachment"}
                  </button>
                </form>

                {detailState.attachments.length > 0 ? (
                  <div className="attachment-grid top-gap">
                    {detailState.attachments.map((attachment) => (
                      <article className="attachment-card" key={attachment.id}>
                        <img alt={attachment.original_filename} src={attachment.file_url} />
                        <div className="attachment-meta">
                          <strong>{attachment.original_filename}</strong>
                          <span>{new Date(attachment.created_at).toLocaleString()}</span>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="muted-copy top-gap">
                    No attachments have been uploaded for this observation yet.
                  </p>
                )}
              </>
            ) : (
              <p className="muted-copy">
                Select an observation to upload and inspect attachments.
              </p>
            )}
          </section>

          <section className="panel">
            <div className="panel-heading">
              <h2>Activity log</h2>
              <span>{detailState.activity.length} events</span>
            </div>

            {detailState.activity.length > 0 ? (
              <div className="item-list compact-list">
                {detailState.activity.map((entry) => (
                  <article className="list-card" key={entry.id}>
                    <div className="list-card-header">
                      <div>
                        <h3>{entry.action}</h3>
                        <p>
                          {entry.entity_type} #{entry.entity_id}
                        </p>
                      </div>
                      <span className="activity-time">
                        {new Date(entry.created_at).toLocaleString()}
                      </span>
                    </div>
                    <pre className="activity-metadata">
                      {JSON.stringify(entry.metadata, null, 2)}
                    </pre>
                    <div className="list-meta">
                      <span>Performed by #{entry.performed_by}</span>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="muted-copy">
                No activity has been recorded for this observation yet.
              </p>
            )}
          </section>

          <section className="panel">
            <div className="panel-heading">
              <h2>Follow-up notes</h2>
              <span>{detailState.comments.length} notes</span>
            </div>

            {detailState.observation ? (
              <>
                <form className="stacked-form" onSubmit={handleCommentSubmit}>
                  <label>
                    Add note
                    <textarea
                      rows="3"
                      placeholder="Maintenance team informed, issue verified on-site, temporary fix applied..."
                      value={commentForm}
                      onChange={(event) => setCommentForm(event.target.value)}
                    />
                  </label>

                  {commentError ? <p className="form-error">{commentError}</p> : null}

                  <button className="primary-button" disabled={commentSubmitting} type="submit">
                    {commentSubmitting ? "Saving..." : "Add note"}
                  </button>
                </form>

                {detailState.comments.length > 0 ? (
                  <div className="item-list compact-list top-gap">
                    {detailState.comments.map((comment) => (
                      <article className="list-card" key={comment.id}>
                        <div className="list-card-header">
                          <div>
                            <h3>Note #{comment.id}</h3>
                            <p>By user #{comment.created_by}</p>
                          </div>
                          <span className="activity-time">
                            {new Date(comment.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="list-copy">{comment.content}</p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="muted-copy top-gap">
                    No follow-up notes have been added for this observation yet.
                  </p>
                )}
              </>
            ) : (
              <p className="muted-copy">
                Select an observation to view and add follow-up notes.
              </p>
            )}
          </section>
        </div>
      </div>
    </section>
  );
}
