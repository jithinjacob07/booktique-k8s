{{- define "booktique.name" -}}
{{- .Release.Name | trunc 50 | trimSuffix "-" -}}
{{- end -}}

{{- define "booktique.labels" -}}
app.kubernetes.io/part-of: booktique
app.kubernetes.io/managed-by: {{ .Release.Service }}
helm.sh/chart: {{ .Chart.Name }}-{{ .Chart.Version }}
{{- end -}}

{{- define "booktique.mongoUrl" -}}
mongodb://{{ include "booktique.name" . }}-mongodb-0.{{ include "booktique.name" . }}-mongodb:27017/booktique
{{- end -}}
